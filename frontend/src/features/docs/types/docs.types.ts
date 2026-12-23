export interface DocsSectionLink {
  id: string;
  title: string;
}

export interface CodeSample {
  id: string;
  label: string;
  filename?: string;
  code: string;
}
