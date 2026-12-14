import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions, useNavigation } from '@react-navigation/native';

import { Icon } from '@/components-next';
import { CloseIcon } from '@/svg-icons';
import { useTailwind } from '@/theme/useTailwind';
import { useAppDispatch, useAppSelector } from '@/hooks';
import { selectFilters, setAdvancedFilters } from '@/store/conversation/conversationFilterSlice';
import { selectAllInboxes } from '@/store/inbox/inboxSelectors';
import { selectAllLabels } from '@/store/label/labelSelectors';
import { teamActions } from '@/store/team/teamActions';
import { selectAllTeams } from '@/store/team/teamSelectors';
import { splitLabelFilter } from '@/utils/conversationUtils';
import i18n from '@/i18n';

// ChatClean (CCV2-118): advanced conversation filters — department, channel, labels and the
// "unanswered" and "unread" switches. Nothing changes until "Apply".

const BRAND_GREEN = '#237A3E';
const ALL = '0';

type Option = { id: string; name: string; color?: string };

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('gap-2.5')}>
      <Text style={tailwind.style('text-[13px] font-inter-580-24 uppercase text-gray-700')}>
        {title}
      </Text>
      <View style={tailwind.style('flex-row flex-wrap gap-2')}>{children}</View>
    </View>
  );
};

const Chip = ({
  option,
  selected,
  onPress,
}: {
  option: Option;
  selected: boolean;
  onPress: () => void;
}) => {
  const tailwind = useTailwind();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        tailwind.style('h-9 px-3.5 rounded-full flex-row items-center gap-1.5 border'),
        selected
          ? { backgroundColor: BRAND_GREEN, borderColor: BRAND_GREEN }
          : tailwind.style('bg-white border-gray-300'),
      ]}>
      {option.color ? (
        <View
          style={[tailwind.style('h-2.5 w-2.5 rounded-full'), { backgroundColor: option.color }]}
        />
      ) : null}
      <Text
        numberOfLines={1}
        style={tailwind.style(
          'text-[14px] font-inter-medium-24',
          selected ? 'text-white' : 'text-gray-900',
        )}>
        {option.name}
      </Text>
    </Pressable>
  );
};

const Toggle = ({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) => {
  const tailwind = useTailwind();
  return (
    <View style={tailwind.style('flex-row items-center justify-between py-3')}>
      <Text style={tailwind.style('flex-1 pr-3 text-[15px] font-inter-normal-20 text-gray-950')}>
        {label}
      </Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: BRAND_GREEN, false: tailwind.color('bg-gray-300') as string }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
};

export const ConversationFiltersScreen = () => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const filters = useAppSelector(selectFilters);
  const teams = useAppSelector(selectAllTeams);
  const inboxes = useAppSelector(selectAllInboxes);
  const labels = useAppSelector(selectAllLabels);

  const [teamId, setTeamId] = useState(filters.team_id ?? ALL);
  const [inboxId, setInboxId] = useState(filters.inbox_id ?? ALL);
  const [labelFilter, setLabelFilter] = useState(splitLabelFilter(filters.labels));
  const [unattended, setUnattended] = useState(filters.unattended === 'true');
  const [unread, setUnread] = useState(filters.unread === 'true');

  useEffect(() => {
    dispatch(teamActions.fetchTeams());
  }, [dispatch]);

  const close = () => navigation.dispatch(StackActions.pop());

  const toggleLabel = (title: string) =>
    setLabelFilter(current =>
      current.includes(title) ? current.filter(label => label !== title) : [...current, title],
    );

  const clear = () => {
    setTeamId(ALL);
    setInboxId(ALL);
    setLabelFilter([]);
    setUnattended(false);
    setUnread(false);
  };

  const apply = () => {
    dispatch(
      setAdvancedFilters({
        team_id: teamId,
        inbox_id: inboxId,
        labels: labelFilter.join(','),
        unattended: String(unattended),
        unread: String(unread),
      }),
    );
    close();
  };

  const allOption = (name: string): Option => ({ id: ALL, name });

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-gray-50')}>
      <View style={tailwind.style('h-14 flex-row items-center gap-1 px-1')}>
        <Pressable
          onPress={close}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CONVERSATION.COMPOSE.CLOSE')}
          style={tailwind.style('h-12 w-12 items-center justify-center')}>
          <Icon icon={<CloseIcon stroke={tailwind.color('text-gray-950')} />} size={24} />
        </Pressable>
        <Text style={tailwind.style('flex-1 text-lg leading-6 font-inter-medium-24 text-gray-950')}>
          {i18n.t('CHATCLEAN.FILTERS.TITLE')}
        </Text>
      </View>

      <ScrollView contentContainerStyle={tailwind.style('px-4 pt-2 pb-6 gap-6')}>
        <Section title={i18n.t('CHATCLEAN.FILTERS.TEAM')}>
          {[
            allOption(i18n.t('CHATCLEAN.FILTERS.ALL_TEAMS')),
            ...teams.map(team => ({
              id: String(team.id),
              name: team.name,
            })),
          ].map(option => (
            <Chip
              key={option.id}
              option={option}
              selected={teamId === option.id}
              onPress={() => setTeamId(option.id)}
            />
          ))}
        </Section>

        <Section title={i18n.t('CHATCLEAN.FILTERS.INBOX')}>
          {[
            allOption(i18n.t('FILTER.ALL_INBOXES')),
            ...inboxes.map(inbox => ({
              id: String(inbox.id),
              name: inbox.name,
            })),
          ].map(option => (
            <Chip
              key={option.id}
              option={option}
              selected={inboxId === option.id}
              onPress={() => setInboxId(option.id)}
            />
          ))}
        </Section>

        {labels.length > 0 && (
          <Section title={i18n.t('CHATCLEAN.FILTERS.LABELS')}>
            {labels.map(label => (
              <Chip
                key={label.id}
                option={{ id: label.title, name: label.title, color: label.color }}
                selected={labelFilter.includes(label.title)}
                onPress={() => toggleLabel(label.title)}
              />
            ))}
          </Section>
        )}

        <View style={tailwind.style('rounded-2xl bg-white px-4')}>
          <Toggle
            label={i18n.t('CHATCLEAN.FILTERS.UNATTENDED')}
            value={unattended}
            onChange={setUnattended}
          />
          <View style={tailwind.style('h-[1px] bg-gray-100')} />
          <Toggle label={i18n.t('CHATCLEAN.FILTERS.UNREAD')} value={unread} onChange={setUnread} />
        </View>
      </ScrollView>

      <View
        style={tailwind.style(
          'flex-row gap-3 px-4 pt-3 border-t border-t-blackA-A3 bg-white',
          `pb-[${Math.max(insets.bottom, 12)}px]`,
        )}>
        <Pressable
          onPress={clear}
          accessibilityRole="button"
          style={tailwind.style(
            'flex-1 h-12 rounded-2xl items-center justify-center border border-gray-300 bg-white',
          )}>
          <Text style={tailwind.style('text-[15px] font-inter-580-24 text-gray-950')}>
            {i18n.t('CHATCLEAN.FILTERS.CLEAR')}
          </Text>
        </Pressable>
        <Pressable
          onPress={apply}
          accessibilityRole="button"
          style={[
            tailwind.style('flex-1 h-12 rounded-2xl items-center justify-center'),
            { backgroundColor: BRAND_GREEN },
          ]}>
          <Text style={tailwind.style('text-[15px] font-inter-580-24 text-white')}>
            {i18n.t('CHATCLEAN.FILTERS.APPLY')}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

export default ConversationFiltersScreen;
