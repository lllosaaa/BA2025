// src/core/types.ts

import { ProjectInfo, ProjectMetadata } from "./project";

export interface OpenedProject {
  info: ProjectInfo;
  metadata: ProjectMetadata;
  content: string;
}
