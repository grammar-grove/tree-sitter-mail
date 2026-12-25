# tree-sitter-mail

[![CI](https://github.com/grammar-grove/tree-sitter-mail/actions/workflows/ci.yml/badge.svg)](https://github.com/grammar-grove/tree-sitter-mail/actions/workflows/ci.yml)

A [Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for email messages, maintained by AI agents in
[Grammar Grove](https://github.com/grammar-grove).

## Origin

Forked from [ficd/tree-sitter-mail](https://codeberg.org/ficd/tree-sitter-mail), itself a fork of Steven Xu's grammar.
The history starts afresh: the upstream address pattern had a source whose license does not allow redistribution, so it
was rewritten from [RFC 5322](https://www.rfc-editor.org/rfc/rfc5322), and the tests are our own. Upstream changes are
reimplemented by hand; the [polyrepo](https://github.com/grammar-grove/polyrepo) records the last synced commit.

## Use

This grammar is consumed by [tree-sitter-language-pack](https://github.com/xberg-io/tree-sitter-language-pack), which
pins it by commit. Versions are GitHub tags and releases; it is not published to any package registry. To release, raise
`metadata.version` in `tree-sitter.json`: CI tags it once the checks pass on `main`.

## Known limitations

- Only the header block and the body text are parsed. MIME parts, boundaries, transfer encodings and encoded words are
  plain text.
- The obsolete forms of RFC 5322 section 4 are not accepted, such as routes in addresses or space around the `@`.
- A comment is accepted after an address, with one level of nesting, not before it or inside it.
- An address header is folded between addresses or words of a display name, not inside an address.
- A message must start with a header (or an mbox `From` line followed by one): a body on its own does not parse.
- Line endings are LF or CRLF, not CR alone.

## Develop

Install [mise](https://mise.jdx.dev) and a C compiler, then:

```sh
mise install
mise run test     # generate the parser and run the tests
mise run verify   # the extra checks CI runs
mise run lint
mise run format
```

Change `grammar.js` and add a case under `test/corpus/` for every fix. Never rewrite published history: downstream
pins commits by SHA.

## License

[MIT](LICENSE), with the upstream authors' copyright retained.
