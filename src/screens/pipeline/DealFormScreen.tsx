import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, Text, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';

import { Icon } from '@/components-next';
import { CloseIcon } from '@/svg-icons';
import { useAppSelector } from '@/hooks';
import { selectCurrentUserAccount, selectUserId } from '@/store/auth/authSelectors';
import { useTailwind } from '@/theme/useTailwind';
import { showToast } from '@/utils/toastUtils';
import i18n from '@/i18n';
import {
  searchContacts,
  type ContactResult,
} from '@/screens/new-conversation/newConversationService';

import { Chip, SectionLabel } from './components/Chip';
import { DateField } from './components/DateField';
import {
  createDeal,
  fetchAgents,
  fetchPipelines,
  fetchProducts,
  serverMessage,
} from './pipelineService';
import type { AgentOption, Pipeline, Product } from './pipelineTypes';
import {
  BRAND_GREEN,
  DEFAULT_STAGE_COLOR,
  formatCurrency,
  isClosingStage,
  moneyText,
  parseMoney,
} from './pipelineUtils';

// ChatClean (CCV2-120): create an opportunity from the phone with the same fields as the web
// form. With products, the value is their sum (the server recalculates it the same way).

export type DealFormParams = { pipelineId: number | null };

const SEARCH_DEBOUNCE_MS = 350;

type ProductLine = { productId: number; quantity: string; unitPrice: string };

export const DealFormScreen = () => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const params = useRoute<RouteProp<{ DealForm: DealFormParams }, 'DealForm'>>().params;
  const userId = useAppSelector(selectUserId);
  const isAdmin = useAppSelector(selectCurrentUserAccount)?.role === 'administrator';

  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [pipelineId, setPipelineId] = useState(params?.pipelineId ?? 0);
  const [stageId, setStageId] = useState(0);
  const [title, setTitle] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ContactResult[]>([]);
  const [contact, setContact] = useState<ContactResult | null>(null);
  const [assigneeId, setAssigneeId] = useState(userId ?? 0);
  const [notes, setNotes] = useState('');
  const [value, setValue] = useState('');
  const [expectedClose, setExpectedClose] = useState<string | null>(null);
  const [lines, setLines] = useState<ProductLine[]>([]);
  const [isPickingProduct, setIsPickingProduct] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetchPipelines()
      .then(list => {
        setPipelines(list);
        setPipelineId(current =>
          list.some(item => item.id === current)
            ? current
            : ((list.find(item => item.is_default) ?? list[0])?.id ?? 0),
        );
      })
      .catch(() => setPipelines([]));
    fetchProducts()
      .then(setProducts)
      .catch(() => setProducts([]));
    if (isAdmin) {
      fetchAgents()
        .then(setAgents)
        .catch(() => setAgents([]));
    }
  }, [isAdmin]);

  const pipeline = pipelines.find(item => item.id === pipelineId);
  const stages = useMemo(
    () =>
      [...(pipeline?.stages ?? [])]
        .filter(stage => !isClosingStage(stage))
        .sort((a, b) => a.position - b.position),
    [pipeline],
  );

  useEffect(() => {
    setStageId(current =>
      stages.some(stage => stage.id === current) ? current : (stages[0]?.id ?? 0),
    );
  }, [stages]);

  useEffect(() => {
    if (contact || query.trim().length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      searchContacts(query)
        .then(setResults)
        .catch(() => setResults([]));
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [contact, query]);

  const productsTotal = lines.reduce(
    (sum, line) => sum + parseMoney(line.quantity) * parseMoney(line.unitPrice),
    0,
  );
  const canSave = !!stageId && (!!title.trim() || !!contact) && !isSaving;

  const addProduct = (product: Product) => {
    setLines(current => [
      ...current,
      { productId: product.id, quantity: '1', unitPrice: moneyText(product.price) },
    ]);
    setIsPickingProduct(false);
  };

  const updateLine = (index: number, changes: Partial<ProductLine>) =>
    setLines(current => current.map((line, i) => (i === index ? { ...line, ...changes } : line)));

  const save = async () => {
    if (!canSave) return;
    setIsSaving(true);
    try {
      await createDeal({
        title: title.trim(),
        stage_id: stageId,
        contact_id: contact?.id ?? null,
        assignee_id: assigneeId,
        notes: notes.trim(),
        value: lines.length ? productsTotal : parseMoney(value),
        expected_close_date: expectedClose,
        deal_products_attributes: lines.map(line => ({
          product_id: line.productId,
          quantity: Math.max(1, Math.round(parseMoney(line.quantity))),
          unit_price: parseMoney(line.unitPrice),
        })),
      });
      showToast({ message: i18n.t('CHATCLEAN.PIPELINE.CREATED') });
      navigation.dispatch(StackActions.pop());
    } catch (error) {
      showToast({ message: serverMessage(error) ?? i18n.t('ERRORS.COMMON_ERROR') });
      setIsSaving(false);
    }
  };

  const inputStyle = tailwind.style(
    'h-12 px-3.5 rounded-xl border border-gray-300 bg-white',
    'text-[16px] font-inter-420-20 text-gray-950',
  );
  const placeholderColor = tailwind.color('text-gray-700');

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1 bg-gray-50')}>
      <View style={tailwind.style('h-14 flex-row items-center gap-1 px-1')}>
        <Pressable
          onPress={() => navigation.dispatch(StackActions.pop())}
          disabled={isSaving}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={i18n.t('CONVERSATION.COMPOSE.CLOSE')}
          style={tailwind.style('h-12 w-12 items-center justify-center')}>
          <Icon icon={<CloseIcon stroke={tailwind.color('text-gray-950')} />} size={24} />
        </Pressable>
        <Text style={tailwind.style('flex-1 text-lg leading-6 font-inter-medium-24 text-gray-950')}>
          {i18n.t('CHATCLEAN.PIPELINE.NEW_DEAL_TITLE')}
        </Text>
      </View>

      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={tailwind.style('px-4 pt-1 pb-6 gap-6')}>
        <View style={tailwind.style('gap-2.5')}>
          <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.DEAL_NAME')} />
          <TextInput
            value={title}
            onChangeText={setTitle}
            maxLength={120}
            placeholder={i18n.t('CHATCLEAN.PIPELINE.DEAL_NAME_PLACEHOLDER')}
            placeholderTextColor={placeholderColor}
            style={inputStyle}
          />
        </View>

        <View style={tailwind.style('gap-2.5')}>
          <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.CONTACT')} />
          {contact ? (
            <View style={tailwind.style('flex-row items-center gap-3 p-3 rounded-xl bg-white')}>
              <View style={tailwind.style('flex-1')}>
                <Text style={tailwind.style('text-[15px] font-inter-medium-24 text-gray-950')}>
                  {contact.name}
                </Text>
                {contact.phone_number ? (
                  <Text style={tailwind.style('text-[13px] text-gray-700')}>
                    {contact.phone_number}
                  </Text>
                ) : null}
              </View>
              <Pressable onPress={() => setContact(null)} hitSlop={8}>
                <Text
                  style={[tailwind.style('text-[14px] font-inter-580-24'), { color: BRAND_GREEN }]}>
                  {i18n.t('CHATCLEAN.NEW_CONVERSATION.CHANGE')}
                </Text>
              </Pressable>
            </View>
          ) : (
            <>
              <TextInput
                value={query}
                onChangeText={setQuery}
                autoCorrect={false}
                placeholder={i18n.t('CHATCLEAN.NEW_CONVERSATION.SEARCH_PLACEHOLDER')}
                placeholderTextColor={placeholderColor}
                style={inputStyle}
              />
              {results.length > 0 && (
                <View style={tailwind.style('rounded-xl bg-white overflow-hidden')}>
                  {results.map((item, index) => (
                    <Pressable
                      key={item.id}
                      onPress={() => {
                        setContact(item);
                        setQuery('');
                      }}
                      style={tailwind.style(
                        'px-3.5 py-2.5',
                        index > 0 ? 'border-t border-gray-100' : '',
                      )}>
                      <Text
                        numberOfLines={1}
                        style={tailwind.style('text-[15px] font-inter-medium-24 text-gray-950')}>
                        {item.name}
                      </Text>
                      {item.phone_number ? (
                        <Text style={tailwind.style('text-[13px] text-gray-700')}>
                          {item.phone_number}
                        </Text>
                      ) : null}
                    </Pressable>
                  ))}
                </View>
              )}
            </>
          )}
        </View>

        {pipelines.length > 1 && (
          <View style={tailwind.style('gap-2.5')}>
            <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.PIPELINE')} />
            <View style={tailwind.style('flex-row flex-wrap gap-2')}>
              {pipelines.map(item => (
                <Chip
                  key={item.id}
                  label={item.name}
                  selected={pipelineId === item.id}
                  onPress={() => setPipelineId(item.id)}
                />
              ))}
            </View>
          </View>
        )}

        <View style={tailwind.style('gap-2.5')}>
          <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.STAGE')} />
          <View style={tailwind.style('flex-row flex-wrap gap-2')}>
            {stages.map(stage => (
              <Chip
                key={stage.id}
                label={stage.name}
                dotColor={stage.color || DEFAULT_STAGE_COLOR}
                selected={stageId === stage.id}
                onPress={() => setStageId(stage.id)}
              />
            ))}
          </View>
        </View>

        {isAdmin && agents.length > 1 && (
          <View style={tailwind.style('gap-2.5')}>
            <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.ASSIGNEE')} />
            <View style={tailwind.style('flex-row flex-wrap gap-2')}>
              {agents.map(agent => (
                <Chip
                  key={agent.id}
                  label={agent.name}
                  selected={assigneeId === agent.id}
                  onPress={() => setAssigneeId(agent.id)}
                />
              ))}
            </View>
          </View>
        )}

        <View style={tailwind.style('gap-2.5')}>
          <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.PRODUCTS')} />
          {lines.map((line, index) => {
            const product = products.find(item => item.id === line.productId);
            return (
              <View
                key={`${line.productId}-${index}`}
                style={tailwind.style('rounded-xl bg-white p-3 gap-2')}>
                <View style={tailwind.style('flex-row items-center')}>
                  <Text
                    numberOfLines={1}
                    style={tailwind.style('flex-1 text-[15px] font-inter-medium-24 text-gray-950')}>
                    {product?.name}
                  </Text>
                  <Pressable
                    onPress={() => setLines(current => current.filter((_, i) => i !== index))}
                    hitSlop={8}>
                    <Text style={tailwind.style('text-[13px] text-ruby-900')}>
                      {i18n.t('CHATCLEAN.PIPELINE.REMOVE')}
                    </Text>
                  </Pressable>
                </View>
                <View style={tailwind.style('flex-row gap-2')}>
                  <View style={tailwind.style('w-[88px] gap-1')}>
                    <Text style={tailwind.style('text-[12px] text-gray-700')}>
                      {i18n.t('CHATCLEAN.PIPELINE.QUANTITY')}
                    </Text>
                    <TextInput
                      value={line.quantity}
                      onChangeText={quantity => updateLine(index, { quantity })}
                      keyboardType="number-pad"
                      style={inputStyle}
                    />
                  </View>
                  <View style={tailwind.style('flex-1 gap-1')}>
                    <Text style={tailwind.style('text-[12px] text-gray-700')}>
                      {i18n.t('CHATCLEAN.PIPELINE.UNIT_PRICE')}
                    </Text>
                    <TextInput
                      value={line.unitPrice}
                      onChangeText={unitPrice => updateLine(index, { unitPrice })}
                      keyboardType="decimal-pad"
                      style={inputStyle}
                    />
                  </View>
                </View>
              </View>
            );
          })}
          {isPickingProduct ? (
            <View style={tailwind.style('flex-row flex-wrap gap-2')}>
              {products.map(product => (
                <Chip
                  key={product.id}
                  label={`${product.name} · ${formatCurrency(product.price)}`}
                  selected={false}
                  onPress={() => addProduct(product)}
                />
              ))}
            </View>
          ) : products.length > 0 ? (
            <Pressable onPress={() => setIsPickingProduct(true)} hitSlop={8}>
              <Text
                style={[tailwind.style('text-[14px] font-inter-580-24'), { color: BRAND_GREEN }]}>
                {i18n.t('CHATCLEAN.PIPELINE.ADD_PRODUCT')}
              </Text>
            </Pressable>
          ) : (
            <Text style={tailwind.style('text-[13px] text-gray-700')}>
              {i18n.t('CHATCLEAN.PIPELINE.NO_PRODUCTS')}
            </Text>
          )}
        </View>

        <View style={tailwind.style('flex-row gap-2')}>
          <View style={tailwind.style('flex-1 gap-2.5')}>
            <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.VALUE')} />
            {lines.length ? (
              <View style={[inputStyle, tailwind.style('justify-center bg-gray-100')]}>
                <Text style={tailwind.style('text-[16px] text-gray-950')}>
                  {formatCurrency(productsTotal)}
                </Text>
              </View>
            ) : (
              <TextInput
                value={value}
                onChangeText={setValue}
                keyboardType="decimal-pad"
                placeholder="0,00"
                placeholderTextColor={placeholderColor}
                style={inputStyle}
              />
            )}
          </View>
          <View style={tailwind.style('flex-1 gap-2.5')}>
            <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.EXPECTED_CLOSE')} />
            <DateField
              label={i18n.t('CHATCLEAN.PIPELINE.PICK_DATE')}
              value={expectedClose}
              onChange={setExpectedClose}
            />
          </View>
        </View>

        <View style={tailwind.style('gap-2.5')}>
          <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.NOTES')} />
          <TextInput
            value={notes}
            onChangeText={setNotes}
            multiline
            textAlignVertical="top"
            placeholder={i18n.t('CHATCLEAN.PIPELINE.NOTES_PLACEHOLDER')}
            placeholderTextColor={placeholderColor}
            style={tailwind.style(
              'min-h-[96px] px-3.5 py-3 rounded-xl border border-gray-300 bg-white',
              'text-[16px] font-inter-420-20 text-gray-950',
            )}
          />
        </View>
      </KeyboardAwareScrollView>

      <View
        style={tailwind.style(
          'px-4 pt-3 border-t border-t-blackA-A3 bg-white',
          `pb-[${Math.max(insets.bottom, 12)}px]`,
        )}>
        <Pressable
          onPress={save}
          disabled={!canSave}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave }}
          style={[
            tailwind.style('h-12 rounded-2xl items-center justify-center'),
            { backgroundColor: BRAND_GREEN, opacity: canSave ? 1 : 0.5 },
          ]}>
          {isSaving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={tailwind.style('text-[15px] font-inter-580-24 text-white')}>
              {i18n.t('CHATCLEAN.PIPELINE.SAVE_DEAL')}
            </Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
};

export default DealFormScreen;
