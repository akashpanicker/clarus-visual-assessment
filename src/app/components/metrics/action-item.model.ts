export interface ActionItem {
  id: number;
  level: string;
  source: string;
  status: string;
}

export interface AlertPayload {
  recipients: string[];
  group?: string;
  when: string;
  channels: string[];
  message: string;
  items: ActionItem[];
}
