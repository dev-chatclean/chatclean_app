import React from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBrandColors } from '@/theme/brand';
import i18n from '@/i18n';

import type { Stage } from '../pipelineTypes';
import { LOSS_REASONS, WIN_REASONS } from '../pipelineUtils';
import { Chip } from './Chip';
import { PillButton, SheetHeader } from './SheetParts';

// ChatClean (CCV2-126): a card dropped on a closing stage asks the reason the web asks for.
// The loss reason is required; the win reason can be skipped.
export const MoveReasonSheet = ({
  stage,
  onClose,
  onConfirm,
}: {
  stage: Stage | null;
  onClose: () => void;
  onConfirm: (reason: string | null) => void;
}) => {
  const colors = useBrandColors();
  const insets = useSafeAreaInsets();
  const lost = stage?.stage_type === 'lost';
  const reasons = lost ? LOSS_REASONS : WIN_REASONS;

  return (
    <Modal visible={!!stage} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CONVERSATION.COMPOSE.CLOSE')}
          style={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            left: 0,
            backgroundColor: colors.scrim,
          }}
        />
        <View
          style={{
            marginHorizontal: 16,
            marginBottom: Math.max(insets.bottom, 16),
            padding: 20,
            gap: 16,
            borderRadius: 24,
            borderWidth: 1,
            borderColor: colors.outlineStrong,
            backgroundColor: colors.background,
          }}>
          <SheetHeader
            icon="pipeline"
            twoTone={false}
            title={i18n.t(
              lost ? 'CHATCLEAN.PIPELINE.MOVE_LOSS_REASON' : 'CHATCLEAN.PIPELINE.WIN_REASON',
            )}
            onClose={onClose}
          />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {reasons.map(reason => (
              <Chip
                key={reason}
                tone="tonal"
                label={i18n.t(`CHATCLEAN.PIPELINE.REASONS.${reason.toUpperCase()}`)}
                selected={false}
                onPress={() => onConfirm(reason)}
              />
            ))}
          </View>
          {lost ? null : (
            <View style={{ flexDirection: 'row' }}>
              <PillButton
                tone="outline"
                label={i18n.t('CHATCLEAN.PIPELINE.MOVE_WITHOUT_REASON')}
                onPress={() => onConfirm(null)}
              />
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};
