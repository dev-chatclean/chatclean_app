import { DeviceEventEmitter } from 'react-native';

// ChatClean (CCV2-121, CCV2-122): real-time events of the ChatClean modules, relayed from the
// ActionCable connector to the screens that are open.
export const INTERNAL_CHAT_MESSAGE = 'chatclean.internal_chat_message';
export const TASK_REMINDER = 'chatclean.task_reminder';

export const emitChatcleanEvent = (event: string, data: unknown) =>
  DeviceEventEmitter.emit(event, data);

export const onChatcleanEvent = <T>(event: string, listener: (data: T) => void) =>
  DeviceEventEmitter.addListener(event, listener);
