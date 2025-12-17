export enum ViewMode {
  Chat = 'CHAT',
  Vision = 'VISION',
  Live = 'LIVE'
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface VisionState {
  image: string | null;
  analysis: string | null;
  isLoading: boolean;
}