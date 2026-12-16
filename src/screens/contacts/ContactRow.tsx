import React from 'react';
import { Pressable, Text, View } from 'react-native';

import { Avatar, getInitials } from '@/components-next';
import { brandType, useBrandColors } from '@/theme/brand';
import type { ContactResult } from '@/screens/new-conversation/newConversationService';

// ChatClean (CCV2-125): contact row of the Figma "Contatos" list, shared by the contacts
// screen and the "Novo atendimento" modal.
export const ContactAvatar = ({ contact }: { contact: ContactResult }) => {
  const colors = useBrandColors();
  const name = contact.name ?? contact.phone_number ?? '';
  return (
    <Avatar
      size="2xl"
      name={name}
      src={contact.thumbnail ? { uri: contact.thumbnail } : undefined}
      fallback={
        <View
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            borderRadius: 999,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.primaryContainer,
          }}>
          <Text style={[brandType.label14, { color: colors.primary }]}>
            {getInitials(name) ?? '#'}
          </Text>
        </View>
      }
    />
  );
};

export const ContactRow = ({
  contact,
  selected,
  first,
  trailing,
  onPress,
}: {
  contact: ContactResult;
  selected?: boolean;
  first?: boolean;
  trailing?: React.ReactNode;
  onPress?: () => void;
}) => {
  const colors = useBrandColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderTopWidth: first ? 0 : 1,
        borderTopColor: colors.outlineSoft,
        backgroundColor: pressed || selected ? colors.surfaceContainer : 'transparent',
      })}>
      <ContactAvatar contact={contact} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text numberOfLines={1} style={[brandType.label16, { color: colors.onSurface }]}>
          {contact.name}
        </Text>
        {contact.phone_number ? (
          <Text numberOfLines={1} style={[brandType.body14, { color: colors.onSurfaceVariant }]}>
            {contact.phone_number}
          </Text>
        ) : null}
      </View>
      {trailing}
    </Pressable>
  );
};
