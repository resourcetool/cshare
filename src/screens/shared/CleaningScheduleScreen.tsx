import React, { useEffect, useMemo, useState } from 'react';
import { Alert } from 'react-native';
import firestore from '@react-native-firebase/firestore';
import { Screen } from '../../components/Screen';
import { DateTimeField } from '../../components/DateTimeField';
import { Badge, Body, Button, Card, Chip, ChipRow, Heading, Label, Notice, SectionTitle, Small, TextField, Title } from '../../components/ui';
import { useAppData } from '../../context/AppDataContext';
import { useLive } from '../../hooks/useLive';
import { MinistryGroup } from '../../types';
import { subscribeToGroups } from '../../services/groupService';
import { space } from '../../theme';
import { friendlyError } from '../../utils/errors';

type WeeklyCleaning = { id: string; startDate: string; endDate: string; groupIds: string[]; groupNames: string[] };
type MonthlyCleaning = { id: string; status: 'our_congregation' | 'another_congregation' | 'not_scheduled'; otherCongregation?: string };
const monthKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const monthLabel = (key: string) => new Date(`${key}-01T12:00:00`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
const firstSaturday = (key: string) => { const d = new Date(`${key}-01T12:00:00`); return new Date(d.getFullYear(), d.getMonth(), 1 + ((6 - d.getDay() + 7) % 7)); };

export default function CleaningScheduleScreen() {
  const { profile } = useAppData();
  const admin = profile.role === 'admin';
  const groupsLive = useLive<MinistryGroup[]>(subscribeToGroups, []);
  const groups = groupsLive.data ?? [];
  const [weeks, setWeeks] = useState<WeeklyCleaning[]>([]);
  const [monthly, setMonthly] = useState<MonthlyCleaning | null>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [editingWeekId, setEditingWeekId] = useState<string | null>(null);
  const [status, setStatus] = useState<MonthlyCleaning['status']>('our_congregation');
  const [other, setOther] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);
  const [monthKeyValue, setMonthKeyValue] = useState(monthKey());
  const key = monthKeyValue;

  useEffect(() => {
    const db = firestore();
    const monthlyStop = db.collection('cleaningMonths').doc(key).onSnapshot(s => {
      const d = s.exists ? ({ id: s.id, ...s.data() } as MonthlyCleaning) : null;
      setMonthly(d);
      setStatus(d?.status ?? 'our_congregation');
      setOther(d?.otherCongregation ?? '');
    }, e => setMessage({ tone: 'bad', text: friendlyError(e) }));
    const q = admin
      ? db.collection('cleaningWeeks').orderBy('startDate', 'asc')
      : profile.groupId
        ? db.collection('cleaningWeeks').where('groupIds', 'array-contains', profile.groupId).orderBy('startDate', 'asc')
        : null;
    const weekStop = q ? q.onSnapshot(s => {
      setWeeks(s.docs.map(doc => ({ id: doc.id, ...doc.data() } as WeeklyCleaning)));
      setLoading(false);
    }, e => { setMessage({ tone: 'bad', text: friendlyError(e) }); setLoading(false); }) : (() => { setWeeks([]); setLoading(false); return () => {}; })();
    return () => { monthlyStop(); weekStop(); };
  }, [admin, profile.groupId, key]);

  const setWeekStart = (value: string) => {
    setStartDate(value);
    if (!value) return;
    const d = new Date(`${value}T12:00:00`);
    d.setDate(d.getDate() + 6);
    setEndDate(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
  };

  const groupName = useMemo(() => Object.fromEntries(groups.map(g => [g.id, g.name])), [groups]);
  const saveWeekly = async () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate) || endDate < startDate) {
      setMessage({ tone: 'bad', text: 'Enter valid dates (YYYY-MM-DD), and make sure the end date is not before the start date.' }); return;
    }
    if (selected.length !== 2) { setMessage({ tone: 'bad', text: 'Select exactly two groups for each cleaning week.' }); return; }
    setBusy(true); setMessage(null);
    try {
      const id = editingWeekId ?? startDate;
      await firestore().collection('cleaningWeeks').doc(id).set({ startDate, endDate, groupIds: selected, groupNames: selected.map(g => groupName[g] ?? 'Group'), updatedAt: firestore.FieldValue.serverTimestamp(), updatedBy: profile.id }, { merge: true });
      setStartDate(''); setEndDate(''); setSelected([]); setEditingWeekId(null);
      setMessage({ tone: 'good', text: editingWeekId ? 'Weekly cleaning schedule updated.' : 'Weekly cleaning schedule saved.' });
    } catch (e) { setMessage({ tone: 'bad', text: friendlyError(e) }); }
    finally { setBusy(false); }
  };
  const saveMonthly = async () => {
    if (!/^\d{4}-\d{2}$/.test(key) || Number(key.slice(5)) < 1 || Number(key.slice(5)) > 12) { setMessage({ tone: 'bad', text: 'Enter the month as YYYY-MM.' }); return; }
    if (status === 'another_congregation' && !other.trim()) { setMessage({ tone: 'bad', text: 'Enter the name of the congregation responsible.' }); return; }
    setBusy(true); setMessage(null);
    try {
      await firestore().collection('cleaningMonths').doc(key).set({ status, otherCongregation: status === 'another_congregation' ? other.trim() : null, month: key, updatedAt: firestore.FieldValue.serverTimestamp(), updatedBy: profile.id }, { merge: true });
      setMessage({ tone: 'good', text: 'Monthly cleaning arrangement saved.' });
    } catch (e) { setMessage({ tone: 'bad', text: friendlyError(e) }); }
    finally { setBusy(false); }
  };
  const editWeek = (week: WeeklyCleaning) => {
    setEditingWeekId(week.id);
    setWeekStart(week.startDate);
    setEndDate(week.endDate);
    setSelected(week.groupIds ?? []);
    setMessage(null);
  };
  const cancelEdit = () => {
    setEditingWeekId(null); setStartDate(''); setEndDate(''); setSelected([]);
  };
  const deleteWeek = (id: string) => {
    Alert.alert('Remove cleaning assignment?', 'This will remove the weekly assignment and notify the affected groups.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => {
        try { await firestore().collection('cleaningWeeks').doc(id).delete(); if (editingWeekId === id) cancelEdit(); setMessage({ tone: 'good', text: 'Weekly schedule removed.' }); }
        catch (e) { setMessage({ tone: 'bad', text: friendlyError(e) }); }
      } },
    ]);
  };

  return <Screen>
    <Title>Kingdom Hall cleaning</Title>
    <Body style={{ marginTop: space.xs }}>See which groups are assigned each week and the congregation's monthly cleaning arrangement.</Body>
    {message ? <Notice tone={message.tone} message={message.text} /> : null}
    <SectionTitle>Monthly congregation cleaning · {monthLabel(key)}</SectionTitle>
    <Card>
      {admin ? <>
        <DateTimeField label="Choose month" mode="date" value={`${monthKeyValue}-01`} onChange={v => setMonthKeyValue(v.slice(0, 7))} />
        <Body>Normally, the congregation cleans on the first Saturday of each month ({firstSaturday(key).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}). Update this if another arrangement has been made.</Body>
        <ChipRow>
          <Chip label="Our congregation" selected={status === 'our_congregation'} onPress={() => setStatus('our_congregation')} />
          <Chip label="Another congregation" selected={status === 'another_congregation'} onPress={() => setStatus('another_congregation')} />
          <Chip label="Not scheduled" selected={status === 'not_scheduled'} onPress={() => setStatus('not_scheduled')} />
        </ChipRow>
        {status === 'another_congregation' ? <TextField label="Congregation responsible" value={other} onChangeText={setOther} placeholder="Enter congregation name" maxLength={100} /> : null}
        <Button label="Save monthly arrangement" onPress={saveMonthly} loading={busy} />
      </> : <>
        <Badge label={monthly?.status === 'another_congregation' ? 'Another congregation' : monthly?.status === 'not_scheduled' ? 'Not scheduled' : 'Our congregation'} tone="info" />
        {monthly?.status === 'another_congregation' ? <Body style={{ marginTop: space.md }}>{monthly.otherCongregation || 'Another congregation'} is responsible this month. Our congregation is not scheduled.</Body> : monthly?.status === 'not_scheduled' ? <Body style={{ marginTop: space.md }}>Our congregation has no monthly cleaning responsibility this month.</Body> : <Body style={{ marginTop: space.md }}>All congregation members are expected to attend the monthly cleaning on {firstSaturday(key).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}, unless an updated arrangement is announced.</Body>}
      </>}
    </Card>
    <SectionTitle>Weekly group cleaning</SectionTitle>
    {admin ? <Card>
      <Heading>Assign two groups</Heading>
      <Small style={{ marginBottom: space.md }}>Enter the week dates and select exactly two groups. Only members of those groups can read that week's assignment.</Small>
      <DateTimeField label="Week starts" mode="date" value={startDate} onChange={setWeekStart} />
      <DateTimeField label="Week ends" mode="date" value={endDate} onChange={setEndDate} />
      <Label style={{ marginBottom: space.sm }}>Select two groups ({selected.length}/2)</Label>
      <ChipRow>{groups.map(g => <Chip key={g.id} label={g.name} selected={selected.includes(g.id)} disabled={!selected.includes(g.id) && selected.length >= 2} onPress={() => setSelected(old => old.includes(g.id) ? old.filter(x => x !== g.id) : [...old, g.id])} />)}</ChipRow>
      <Button label={editingWeekId ? 'Update weekly assignment' : 'Save weekly assignment'} onPress={saveWeekly} loading={busy} disabled={groups.length < 2} />
      {editingWeekId ? <Button label="Cancel editing" variant="ghost" onPress={cancelEdit} disabled={busy} /> : null}
    </Card> : null}
    {loading ? <Body>Loading weekly schedule…</Body> : weeks.length === 0 ? <Card><Body>No weekly cleaning has been assigned to your group yet.</Body></Card> : weeks.map(w => <Card key={w.id}>
      <Heading>{w.startDate} to {w.endDate}</Heading>
      <Body style={{ marginTop: space.xs }}>Responsible groups: {(w.groupNames?.length ? w.groupNames : w.groupIds.map(id => groupName[id] ?? 'Group')).join(' and ')}</Body>
      {admin ? <ChipRow><Button label="Edit assignment" variant="secondary" onPress={() => editWeek(w)} /><Button label="Remove assignment" variant="ghost" onPress={() => deleteWeek(w.id)} /></ChipRow> : null}
    </Card>)}
  </Screen>;
}
