(mailbox) @entry.around
(header_unstructured) @entry.around
(atom_block
  (atom) @entry.inside)

(quote_group) @comment.around

(body_block) @function.around
(body_signature) @function.around
(subject) @function.around
