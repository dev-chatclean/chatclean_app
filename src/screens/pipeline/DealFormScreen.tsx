import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';

import { BrandIcon } from '@/components-next/brand';
import { useAppSelector } from '@/hooks';
import { selectCurrentUserAccount, selectUserId } from '@/store/auth/authSelectors';
import { brandType, useBrandColors } from '@/theme/brand';
import { showToast } from '@/utils/toastUtils';
import i18n from '@/i18n';
import {
  searchContacts,
  type ContactResult,
} from '@/screens/new-conversation/newConversationService';

import { Chip, SectionLabel } from './components/Chip';
import { DateField } from './components/DateField';
import { PillButton, SheetFooter, SheetHeader, useFieldStyles } from './components/SheetParts';
import {
  createDeal,
  fetchAgents,
  fetchPipelines,
  fetchProducts,
  serverMessage,
} from './pipelineService';
import type { AgentOption, Pipeline, Product } from './pipelineTypes';
import {
  DEFAULT_STAGE_COLOR,
  formatCurrency,
  isClosingStage,
  moneyText,
  parseMoney,
} from './pipelineUtils';

// ChatClean (CCV2-120): create an opportunity from the phone with the same fields as the web
// form. With products, the value is their sum (the server recalculates it the same way).
// ChatClean (CCV2-117): drawn as the Figma "Nova oportunidade" modal.

export type DealFormParams = { pipelineId: number | null };

const SEARCH_DEBOUNCE_MS = 350;

type ProductLine = { productId: number; quantity: string; unitPrice: string };

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <View style={{ gap: 6 }}>
    <SectionLabel text={label} />
    {children}
  </View>
);

export const DealFormScreen = () => {
  const colors = useBrandColors();
  const fields = useFieldStyles();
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

  const chipRow = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const;

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 20 }}>
        <SheetHeader
          icon="icon37"
          title={i18n.t('CHATCLEAN.PIPELINE.NEW_DEAL_TITLE')}
          onClose={() => navigation.dispatch(StackActions.pop())}
          closeDisabled={isSaving}
        />
      </View>

      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, gap: 14 }}>
        <Field label={i18n.t('CHATCLEAN.PIPELINE.DEAL_NAME')}>
          <TextInput
            value={title}
            onChangeText={setTitle}
            maxLength={120}
            placeholder={i18n.t('CHATCLEAN.PIPELINE.DEAL_NAME_PLACEHOLDER')}
            placeholderTextColor={fields.placeholder}
            accessibilityLabel={i18n.t('CHATCLEAN.PIPELINE.DEAL_NAME')}
            style={fields.input}
          />
        </Field>

        <Field label={i18n.t('CHATCLEAN.PIPELINE.CONTACT')}>
          {contact ? (
            <View
              style={[
                fields.box,
                { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
              ]}>
              <View style={{ flex: 1 }}>
                <Text style={[brandType.label14, { color: colors.onSurface }]}>{contact.name}</Text>
                {contact.phone_number ? (
                  <Text style={[brandType.body12, { color: colors.onSurfaceVariant }]}>
                    {contact.phone_number}
                  </Text>
                ) : null}
              </View>
              <Pressable onPress={() => setContact(null)} hitSlop={8} accessibilityRole="button">
                <Text style={[brandType.label14, { color: colors.primary }]}>
                  {i18n.t('CHATCLEAN.NEW_CONVERSATION.CHANGE')}
                </Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={[fields.box, { flexDirection: 'row', alignItems: 'center', gap: 10 }]}>
                <BrandIcon name="search" size={18} color={colors.onSurfaceVariant} />
                <TextInput
                  value={query}
                  onChangeText={setQuery}
                  autoCorrect={false}
                  placeholder={i18n.t('CHATCLEAN.NEW_CONVERSATION.SEARCH_PLACEHOLDER')}
                  placeholderTextColor={fields.placeholder}
                  accessibilityLabel={i18n.t('CHATCLEAN.PIPELINE.CONTACT')}
                  style={[fields.input, { flex: 1, borderWidth: 0, paddingHorizontal: 0 }]}
                />
              </View>
              {results.length > 0 ? (
                <View
                  style={{
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.outlineStrong,
                    backgroundColor: colors.background,
                    overflow: 'hidden',
                  }}>
                  {results.map((item, index) => (
                    <Pressable
                      key={item.id}
                      onPress={() => {
                        setContact(item);
                        setQuery('');
                      }}
                      accessibilityRole="button"
                      style={({ pressed }) => ({
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderTopWidth: index > 0 ? 1 : 0,
                        borderTopColor: colors.outline,
                        backgroundColor: pressed ? colors.surfaceContainer : 'transparent',
                      })}>
                      <Text
                        numberOfLines={1}
                        style={[brandType.label14, { color: colors.onSurface }]}>
                        {item.name}
                      </Text>
                      {item.phone_number ? (
                        <Text style={[brandType.body12, { color: colors.onSurfaceVariant }]}>
                          {item.phone_number}
                        </Text>
                      ) : null}
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </>
          )}
        </Field>

        {pipelines.length > 1 ? (
          <Field label={i18n.t('CHATCLEAN.PIPELINE.PIPELINE')}>
            <View style={chipRow}>
              {pipelines.map(item => (
                <Chip
                  key={item.id}
                  tone="tonal"
                  label={item.name}
                  selected={pipelineId === item.id}
                  onPress={() => setPipelineId(item.id)}
                />
              ))}
            </View>
          </Field>
        ) : null}

        <Field label={i18n.t('CHATCLEAN.PIPELINE.STAGE')}>
          <View style={chipRow}>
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
        </Field>

        {isAdmin && agents.length > 1 ? (
          <Field label={i18n.t('CHATCLEAN.PIPELINE.ASSIGNEE')}>
            <View style={chipRow}>
              {agents.map(agent => (
                <Chip
                  key={agent.id}
                  tone="tonal"
                  label={agent.name}
                  selected={assigneeId === agent.id}
                  onPress={() => setAssigneeId(agent.id)}
                />
              ))}
            </View>
          </Field>
        ) : null}

        <View
          style={{
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 10,
            gap: 8,
            backgroundColor: colors.surfaceLow,
          }}>
          <SectionLabel text={i18n.t('CHATCLEAN.PIPELINE.PRODUCTS')} />
          {lines.map((line, index) => {
            const product = products.find(item => item.id === line.productId);
            return (
              <View
                key={`${line.productId}-${index}`}
                style={{
                  gap: 8,
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: colors.background,
                }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text
                    numberOfLines={1}
                    style={[brandType.label14, { flex: 1, color: colors.onSurface }]}>
                    {product?.name}
                  </Text>
                  <Pressable
                    onPress={() => setLines(current => current.filter((_, i) => i !== index))}
                    hitSlop={8}
                    accessibilityRole="button">
                    <Text style={[brandType.label12, { color: colors.lost }]}>
                      {i18n.t('CHATCLEAN.PIPELINE.REMOVE')}
                    </Text>
                  </Pressable>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <View style={{ width: 88, gap: 4 }}>
                    <Text style={[brandType.body12, { color: colors.onSurfaceVariant }]}>
                      {i18n.t('CHATCLEAN.PIPELINE.QUANTITY')}
                    </Text>
                    <TextInput
                      value={line.quantity}
                      onChangeText={quantity => updateLine(index, { quantity })}
                      keyboardType="number-pad"
                      accessibilityLabel={i18n.t('CHATCLEAN.PIPELINE.QUANTITY')}
                      style={fields.input}
                    />
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[brandType.body12, { color: colors.onSurfaceVariant }]}>
                      {i18n.t('CHATCLEAN.PIPELINE.UNIT_PRICE')}
                    </Text>
                    <TextInput
                      value={line.unitPrice}
                      onChangeText={unitPrice => updateLine(index, { unitPrice })}
                      keyboardType="decimal-pad"
                      accessibilityLabel={i18n.t('CHATCLEAN.PIPELINE.UNIT_PRICE')}
                      style={fields.input}
                    />
                  </View>
                </View>
              </View>
            );
          })}
          {isPickingProduct ? (
            <View style={chipRow}>
              {products.map(product => (
                <Chip
                  key={product.id}
                  tone="tonal"
                  label={`${product.name} · ${formatCurrency(product.price)}`}
                  selected={false}
                  onPress={() => addProduct(product)}
                />
              ))}
            </View>
          ) : products.length > 0 ? (
            <Pressable
              onPress={() => setIsPickingProduct(true)}
              hitSlop={8}
              accessibilityRole="button">
              <Text style={[brandType.label12, { color: colors.primary }]}>
                {i18n.t('CHATCLEAN.PIPELINE.ADD_PRODUCT')}
              </Text>
            </Pressable>
          ) : (
            <Text style={[brandType.body12, { color: colors.onSurfaceVariant }]}>
              {i18n.t('CHATCLEAN.PIPELINE.NO_PRODUCTS')}
            </Text>
          )}
        </View>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Field label={i18n.t('CHATCLEAN.PIPELINE.VALUE_BRL')}>
              {lines.length ? (
                <View style={[fields.box, { height: 42, justifyContent: 'center' }]}>
                  <Text style={[brandType.body14, { color: colors.onSurface }]}>
                    {formatCurrency(productsTotal)}
                  </Text>
                </View>
              ) : (
                <TextInput
                  value={value}
                  onChangeText={setValue}
                  keyboardType="decimal-pad"
                  placeholder="0,00"
                  placeholderTextColor={fields.placeholder}
                  accessibilityLabel={i18n.t('CHATCLEAN.PIPELINE.VALUE_BRL')}
                  style={fields.input}
                />
              )}
            </Field>
          </View>
          <View style={{ flex: 1 }}>
            <Field label={i18n.t('CHATCLEAN.PIPELINE.CLOSING')}>
              <View style={{ flexDirection: 'row' }}>
                <DateField
                  label={i18n.t('CHATCLEAN.PIPELINE.PICK_DATE')}
                  value={expectedClose}
                  onChange={setExpectedClose}
                />
              </View>
            </Field>
          </View>
        </View>

        <Field label={i18n.t('CHATCLEAN.PIPELINE.NOTES')}>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            multiline
            textAlignVertical="top"
            placeholder={i18n.t('CHATCLEAN.PIPELINE.NOTES_PLACEHOLDER')}
            placeholderTextColor={fields.placeholder}
            accessibilityLabel={i18n.t('CHATCLEAN.PIPELINE.NOTES')}
            style={fields.multiline}
          />
        </Field>
      </KeyboardAwareScrollView>

      <SheetFooter bottom={insets.bottom}>
        <PillButton
          label={i18n.t('CHATCLEAN.PIPELINE.SAVE_DEAL')}
          onPress={save}
          disabled={!canSave}
          loading={isSaving}
        />
      </SheetFooter>
    </SafeAreaView>
  );
};

export default DealFormScreen;
