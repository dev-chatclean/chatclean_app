import { View } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useAppSelector } from '@/hooks';
import { selectLoggedIn } from '@/store/auth/authSelectors';

import { IOS_DESIGN } from '@/utils';

import { AuthStack } from '../stack';
import ChatScreen from '@/screens/chat-screen/ChatScreen';
import ComposeScreen from '@/screens/chat-screen/ComposeScreen';
import MacrosScreen from '@/screens/chat-screen/MacrosScreen';
import BulkPickerScreen from '@/screens/conversations/BulkPickerScreen';
import ConversationActionsScreen from '@/screens/chat-screen/ConversationActionsScreen';
import ContactDetailsScreen from '@/screens/contact-details/ContactDetailsScreen';
import DashboardScreen from '@/screens/dashboard/DashboardScreen';
import EmailMessageScreen from '@/screens/email-message/EmailMessageScreen';
import SearchScreen from '@/screens/search/SearchScreen';
import ResolveAttributesScreen from '@/screens/resolve-attributes/ResolveAttributesScreen';
import type { ResolveAttributesParams } from '@/screens/resolve-attributes/useRequiredAttributes';
import ConversationFiltersScreen from '@/screens/conversation-filters/ConversationFiltersScreen';
import NewConversationScreen from '@/screens/new-conversation/NewConversationScreen';
import DealDetailScreen, { type DealDetailParams } from '@/screens/pipeline/DealDetailScreen';
import DealFormScreen, { type DealFormParams } from '@/screens/pipeline/DealFormScreen';
import TasksScreen from '@/screens/tasks/TasksScreen';
import { ContactsScreen } from '@/screens/contacts/ContactsScreen';
import TaskFormScreen, { type TaskFormParams } from '@/screens/tasks/TaskFormScreen';
import InternalChatListScreen from '@/screens/internal-chat/InternalChatListScreen';
import { MessageReportsScreen } from '@/screens/moderation/MessageReportsScreen';
import InternalChatRoomScreen, {
  type InternalChatRoomParams,
} from '@/screens/internal-chat/InternalChatRoomScreen';
import NewInternalChatScreen from '@/screens/internal-chat/NewInternalChatScreen';
import TransferConversationScreen, {
  type TransferConversationParams,
} from '@/screens/transfer-conversation/TransferConversationScreen';
import InboxScreen from '@/screens/inbox/InboxScreen';
import CloseConversationScreen, {
  type CloseConversationParams,
} from '@/screens/close-conversation/CloseConversationScreen';

import { SideColumnDivider } from './SideColumnDivider';
import { LayoutChangeCover } from './LayoutChangeCover';
import { GlassToastHost } from '@/components-next/toast';
import { InAppCallScreen } from '@/screens/call';
import { Tabs } from './Tabs';

export type TabParamList = {
  Home: undefined;
  Conversations: undefined;
  Pipeline: undefined;
  Settings: undefined;
  Login: undefined;
  ConfigInstallationURL: undefined;
  ForgotPassword: undefined;
  Search: undefined;
};

export type TabBarExcludedScreenParamList = {
  Tab: undefined;
  ChatScreen: {
    conversationId: number;
    primaryActorId?: number;
    primaryActorType?: string;
    messageId?: number;
    instant?: boolean;
  };
  ContactDetails: { conversationId?: number; contactId?: number };
  ComposeScreen: { conversationId: number };
  MacrosScreen: { conversationId: number };
  ConversationActionsScreen: { conversationId: number };
  BulkPicker: { kind: 'assign' | 'label' };
  ConversationActions: undefined;
  Dashboard: { url: string };
  EmailMessage: { conversationId: number; messageId: number };
  Login: undefined;
  SearchScreen: undefined;
  ImageScreen: undefined;
  ConversationDetails: undefined;
  ConversationAction: undefined;
  ResolveAttributes: ResolveAttributesParams;
  TransferConversation: TransferConversationParams;
  ConversationFilters: undefined;
  NewConversation: undefined;
  DealDetail: DealDetailParams;
  DealForm: DealFormParams;
  Tasks: undefined;
  Contacts: undefined;
  TaskForm: TaskFormParams;
  MessageReports: undefined;
  InternalChats: undefined;
  InternalChatRoom: InternalChatRoomParams;
  NewInternalChat: undefined;
  CloseConversation: CloseConversationParams;
  Notifications: undefined;
};
const Stack = createNativeStackNavigator<TabBarExcludedScreenParamList>();

const sidePageOptions = IOS_DESIGN
  ? ({ animation: 'slide_from_right' } as const)
  : ({ presentation: 'modal', animation: 'slide_from_bottom' } as const);

export const AppTabs = () => {
  const isLoggedIn = useAppSelector(selectLoggedIn);

  if (isLoggedIn) {
    return (
      <View style={{ flex: 1 }}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Tab" component={Tabs} />
          <Stack.Screen
            options={({ route }) => ({
              animation: route.params?.instant ? 'none' : 'slide_from_right',
            })}
            name="ChatScreen"
            component={ChatScreen}
          />
          <Stack.Screen
            options={sidePageOptions}
            name="ContactDetails"
            component={ContactDetailsScreen}
          />
          <Stack.Screen options={sidePageOptions} name="Dashboard" component={DashboardScreen} />
          <Stack.Screen
            options={sidePageOptions}
            name="EmailMessage"
            component={EmailMessageScreen}
          />
          <Stack.Screen
            options={{ animation: 'slide_from_right' }}
            name="ComposeScreen"
            component={ComposeScreen}
          />
          <Stack.Screen
            options={{ animation: 'slide_from_right' }}
            name="MacrosScreen"
            component={MacrosScreen}
          />
          <Stack.Screen
            options={{ animation: 'slide_from_right' }}
            name="ConversationActionsScreen"
            component={ConversationActionsScreen}
          />
          <Stack.Screen
            options={{ presentation: 'modal' }}
            name="BulkPicker"
            component={BulkPickerScreen}
          />
          <Stack.Screen
            options={{ presentation: 'modal' }}
            name="ResolveAttributes"
            component={ResolveAttributesScreen}
          />
          <Stack.Screen
            options={{ presentation: 'modal' }}
            name="TransferConversation"
            component={TransferConversationScreen}
          />
          <Stack.Screen
            options={{ presentation: 'modal' }}
            name="ConversationFilters"
            component={ConversationFiltersScreen}
          />
          <Stack.Screen
            options={{ presentation: 'modal' }}
            name="NewConversation"
            component={NewConversationScreen}
          />
          <Stack.Screen
            options={{ presentation: 'modal' }}
            name="DealDetail"
            component={DealDetailScreen}
          />
          <Stack.Screen
            options={{ presentation: 'modal' }}
            name="DealForm"
            component={DealFormScreen}
          />
          <Stack.Screen
            options={{ animation: 'slide_from_right' }}
            name="Tasks"
            component={TasksScreen}
          />
          <Stack.Screen
            options={{ animation: 'slide_from_right' }}
            name="Contacts"
            component={ContactsScreen}
          />
          <Stack.Screen
            options={{ presentation: 'modal' }}
            name="TaskForm"
            component={TaskFormScreen}
          />
          <Stack.Screen
            options={{ animation: 'slide_from_right' }}
            name="MessageReports"
            component={MessageReportsScreen}
          />
          <Stack.Screen
            options={{ animation: 'slide_from_right' }}
            name="InternalChats"
            component={InternalChatListScreen}
          />
          <Stack.Screen
            options={{ animation: 'slide_from_right' }}
            name="InternalChatRoom"
            component={InternalChatRoomScreen}
          />
          <Stack.Screen
            options={{ presentation: 'modal' }}
            name="NewInternalChat"
            component={NewInternalChatScreen}
          />
          <Stack.Screen
            options={{ presentation: 'modal' }}
            name="CloseConversation"
            component={CloseConversationScreen}
          />
          <Stack.Screen
            options={{ animation: 'slide_from_right' }}
            name="Notifications"
            component={InboxScreen}
          />
          <Stack.Screen
            options={{ headerShown: false, animation: 'slide_from_right' }}
            name="SearchScreen"
            component={SearchScreen}
          />
        </Stack.Navigator>
        <SideColumnDivider />
        <LayoutChangeCover />
        <InAppCallScreen />
        <GlassToastHost />
      </View>
    );
  } else {
    return (
      <View style={{ flex: 1 }}>
        <AuthStack />
        <GlassToastHost />
      </View>
    );
  }
};
