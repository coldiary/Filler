// Content script barrel — bundles all content scripts into a single file.
// Order matters: field-matchers is imported by autofill and form-listener.
import './field-matchers';
import './autofill';
import './form-listener';
