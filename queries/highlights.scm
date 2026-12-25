(envelope) @comment

[
  (header_field)
  (header_field_email)
  (header_field_subject)
] @keyword

(header_separator) @punctuation.delimiter
(mailbox_sep) @punctuation.delimiter
(email_delimiter) @punctuation.bracket

(subject) @markup.heading
(header_unstructured) @string

(atom) @variable
(quoted_string) @string
(email_address) @string.special
(comment) @comment

(quote_marker) @punctuation.special
(quote_contents) @markup.quote

(body_signature_separator) @punctuation.special
(body_signature) @comment
