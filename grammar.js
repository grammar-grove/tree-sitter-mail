/**
 * @file Grammar for email messages (RFC 5322), as written and edited by mail clients
 * @author Steven Xu <stevenxxiu@gmail.com>
 * @author Daniel Fichtinger <daniel@ficd.ca>
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

// CR alone ends a line in files of classic Mac clients.
const NEWLINE = /\r\n?|\n/;
// A line break followed by indentation continues a header (RFC 5322 section 2.2.3).
const FOLDING = /[ \t]*(\r\n?|\n)[ \t]+/;

// Addresses follow RFC 5322 section 3.4.1, with the space around "@" of its obsolete forms, plus the non-ASCII characters of RFC 6532.
// atext is every visible character that is not one of the specials ()<>[]:;@\,."
const ATEXT = /[^\x00-\x20\x7f()<>\[\]:;@\\,."]+/.source;
const DOT_ATOM = `${ATEXT}(\\.${ATEXT})*`;
const QUOTED_STRING = /"([^"\\\x00-\x08\x0a-\x1f\x7f]|\\[^\x00-\x08\x0a-\x1f\x7f])*"/.source;
const DOMAIN_LITERAL = /\[[^\[\]\\\x00-\x08\x0a-\x1f\x7f]*\]/.source;
const ADDR_SPEC = `(${DOT_ATOM}|${QUOTED_STRING})[ \\t]*@[ \\t]*(${DOT_ATOM}|${DOMAIN_LITERAL})`;

// An unstructured value: its first line and every indented continuation line that is not blank.
const UNSTRUCTURED = /[^ \t\r\n][^\r\n]*((\r\n?|\n)[ \t]+[^ \t\r\n][^\r\n]*)*/;

/**
 * Field names are case-insensitive.
 *
 * @param {...string} names
 */
const fieldName = (...names) => new RegExp(names.join("|"), "i");

module.exports = grammar({
  name: "mail",

  extras: (_) => [/[ \t]/],

  // A comment after a display name is part of it when another word follows.
  conflicts: ($) => [[$.atom_block], [$.mailbox]],

  rules: {
    source_file: ($) =>
      optional(
        choice(
          seq(
            // The "From " line that starts a message in an mbox file
            optional(seq($.envelope, NEWLINE)),
            $._header,
            repeat(seq(NEWLINE, $._header)),
            optional(seq(NEWLINE, optional(seq($.body_separator, optional($.body))))),
          ),
          // A draft with an empty header section
          seq(alias($._leading_separator, $.body_separator), optional($.body)),
        ),
      ),

    envelope: (_) => token(/From [^ \t\r\n:][^\r\n]*/),

    _header: ($) => choice($.header_email, $.header_subject, $.header_other),

    header_email: ($) => seq($.header_field_email, $.header_separator, optional(FOLDING), optional($._address_list)),

    header_subject: ($) => seq($.header_field_subject, $.header_separator, optional(FOLDING), optional($.subject)),

    header_other: ($) => seq($.header_field, $.header_separator, optional(FOLDING), optional($.header_unstructured)),

    header_separator: (_) => ":",
    // The two specific names come first: on a match of equal length the earlier rule wins.
    header_field_email: (_) => fieldName("from", "to", "cc", "bcc", "reply-to"),
    header_field_subject: (_) => fieldName("subject"),
    header_field: (_) => /[^\x00-\x20\x7f:]+/,

    header_unstructured: (_) => UNSTRUCTURED,
    subject: (_) => UNSTRUCTURED,

    _address_list: ($) => seq($._address, repeat(seq($.mailbox_sep, $._address)), optional($.mailbox_sep)),

    _address: ($) => seq(repeat($._comment), choice($.mailbox, $._group), repeat($._comment)),
    _comment: ($) => seq($.comment, optional(FOLDING)),

    // `name: a@b, c@d;`
    _group: ($) => seq($.atom_block, ":", optional(FOLDING), optional($._address_list), ";"),

    // A display name without an address is not valid mail, but clients expand it as an alias.
    mailbox: ($) => choice(seq($.atom_block, repeat($._comment), $.email), $.email, $.atom_block, $.email_address),

    mailbox_sep: (_) => prec.right(seq(",", optional(FOLDING))),

    atom_block: ($) => seq($._word, repeat(seq(repeat($._comment), $._word))),
    _word: ($) => seq(choice($.atom, $.quoted_string), optional(FOLDING)),

    // Unlike atext, a display name may hold dots, as in `J. Doe`.
    atom: (_) => /[^\x00-\x20\x7f()<>\[\]:;@\\,"]+/,
    quoted_string: (_) => new RegExp(QUOTED_STRING),

    // One level of nesting, as in `(Jane Doe (work))`
    comment: (_) => /\(([^()\\\r\n]|\\[^\r\n]|\(([^()\\\r\n]|\\[^\r\n])*\))*\)/,

    // `<>` is the null address of bounce messages
    email: ($) =>
      prec.right(
        seq(
          alias("<", $.email_delimiter),
          repeat($._comment),
          // The obsolete source route, as in `<@relay.example:jane@example.org>`
          optional(seq(optional($._route), $.email_address, repeat($._comment))),
          alias(">", $.email_delimiter),
          optional(FOLDING),
        ),
      ),
    email_address: (_) => new RegExp(ADDR_SPEC),
    _route: (_) => /@[^<>:\r\n]*:/,

    body_separator: (_) => NEWLINE,
    _leading_separator: (_) => token(prec(-1, NEWLINE)),

    body: ($) => choice(seq(repeat1($._body_part), optional($._signature)), $._signature),

    _body_part: ($) => choice($._empty_line, $.quote_group, $.body_block),

    _signature: ($) => seq($.body_signature_separator, optional($.body_signature)),
    // "-- " on a line of its own (RFC 3676 section 4.3)
    body_signature_separator: (_) => token(prec(1, /-- (\r\n?|\n)/)),
    body_signature: ($) => repeat1(choice($._empty_line, $._body_line, $.quote_group)),

    body_block: ($) => prec.right(repeat1($._body_line)),
    // The last line of a message may have no newline.
    _body_line: (_) => /[^\r\n>][^\r\n]*(\r\n?|\n)?/,
    _empty_line: (_) => NEWLINE,

    quote_group: ($) => prec.right(repeat1($._quoted_line)),
    _quoted_line: ($) => prec.right(seq($.quoted_block, optional(NEWLINE))),
    quoted_block: ($) => prec.right(seq($.quote_marker, optional(choice($.quoted_block, $.quote_contents)))),
    quote_marker: (_) => token(/> ?/),
    // Beats a body line, which also takes the newline and so would win on length.
    quote_contents: (_) => token(prec(2, /[^\r\n>][^\r\n]*/)),
  },
});
