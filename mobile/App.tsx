import { useEffect, useRef, useState } from 'react';
import {
  Alert, BackHandler, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  Share, StyleSheet, Switch, Text, TextInput, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { BlurTargetView, BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CHATS, CONTACTS, DEFAULT_FIELDS, FIELDS, Message, PAPERS, PEOPLE, Paper, Person } from './src/data';

const INK = '#1f3fd1', INK_SOFT = '#eef1fd', TEXT = '#15171c', MUTED = '#6b7180', LINE = '#eceef2';
const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, serif' });

type Tab = 'feed' | 'contacts' | 'post' | 'messages' | 'profile';
type Update = (id: number, change: Partial<Paper>) => void;
type CardActions = { update: Update; onOpen: (p: Paper) => void; onShare: (p: Paper) => void };
// A person's profile or a chat, shown full screen over the current tab
type View2 = { kind: 'person' | 'chat'; id: string } | null;
type Mode = 'simple' | 'abstract';
type Prefs = { sort: 'latest' | 'popular'; mode: Mode; contactsOnly: boolean; fields: string[] };
const DEFAULT_PREFS: Prefs = { sort: 'latest', mode: 'simple', contactsOnly: false, fields: DEFAULT_FIELDS };
const ME = { name: 'Elin Sandberg', role: 'Doktorand i neurovetenskap · Uppsala universitet' };

const TABS = [
  ['feed', 'Flöde', 'reader'],
  ['contacts', 'Kontakter', 'people'],
  ['post', 'Publicera', 'add-circle'],
  ['messages', 'Chatt', 'chatbubbles'],
  ['profile', 'Profil', 'person'],
] as const;

// Clock time for today, otherwise the date
const time = (at: number) => {
  const d = new Date(at);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' });
};

export default function App() {
  return (
    <SafeAreaProvider>
      <Main />
    </SafeAreaProvider>
  );
}

function Main() {
  const [papers, setPapers] = useState(PAPERS);
  const [tab, setTab] = useState<Tab>('feed');
  const [openId, setOpenId] = useState<number | null>(null);
  const [shareId, setShareId] = useState<number | null>(null);
  const [contacts, setContacts] = useState(CONTACTS);
  const [chats, setChats] = useState(CHATS);
  const [view, setView] = useState<View2>(null);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const target = useRef<React.ComponentRef<typeof View>>(null);
  const insets = useSafeAreaInsets();

  // Android back button closes a profile/chat before leaving the app
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!view) return false;
      setView(null);
      return true;
    });
    return () => sub.remove();
  }, [view]);

  const update: Update = (id, change) =>
    setPapers(ps => ps.map(p => (p.id === id ? { ...p, ...change } : p)));
  const send = (to: string, msg: Omit<Message, 'from' | 'at'>) =>
    setChats(c => ({ ...c, [to]: [...(c[to] ?? []), { from: 'me', at: Date.now(), ...msg }] }));
  const toggleContact = (id: string) =>
    setContacts(cs => (cs.includes(id) ? cs.filter(c => c !== id) : [...cs, id]));

  const open = papers.find(p => p.id === openId);
  const sharing = papers.find(p => p.id === shareId);
  const person = view && PEOPLE.find(p => p.id === view.id);
  const actions: CardActions = { update, onOpen: p => setOpenId(p.id), onShare: p => setShareId(p.id) };
  const openPerson = (id: string) => setView({ kind: 'person', id });
  const openChat = (id: string) => setView({ kind: 'chat', id });
  // From an article: close it, then show the poster's profile (your own is the Profil tab)
  const openAuthor = (by: string) => {
    setOpenId(null);
    if (by === 'me') { setView(null); setTab('profile'); } else openPerson(by);
  };

  return (
    <View style={{ flex: 1, backgroundColor: '#fff' }}>
      <StatusBar style="dark" />
      <BlurTargetView ref={target} style={{ flex: 1, backgroundColor: '#fff', paddingTop: insets.top }}>
        {person && view?.kind === 'person' ? (
          <PersonView
            person={person}
            isContact={contacts.includes(person.id)}
            onBack={() => setView(null)}
            onToggle={() => toggleContact(person.id)}
            onMessage={() => openChat(person.id)}
            papers={papers.filter(p => p.by === person.id)}
            {...actions}
          />
        ) : person && view?.kind === 'chat' ? (
          <ChatView
            person={person}
            messages={chats[person.id] ?? []}
            papers={papers}
            onBack={() => setView(null)}
            onSend={text => send(person.id, { text })}
            onOpenPaper={id => setOpenId(id)}
            onOpenPerson={() => openPerson(person.id)}
          />
        ) : (
          <>
            {tab === 'feed' && (
              <Feed papers={papers} prefs={prefs} contacts={contacts} onSettings={() => setSettingsOpen(true)} {...actions} />
            )}
            {tab === 'contacts' && (
              <Contacts contacts={contacts} onOpenPerson={openPerson} onToggle={toggleContact} />
            )}
            {tab === 'post' && (
              <Post onPublish={p => { setPapers(ps => [p, ...ps]); setTab('feed'); }} />
            )}
            {tab === 'messages' && <Messages chats={chats} papers={papers} onOpenChat={openChat} />}
            {tab === 'profile' && <Profile papers={papers} contactCount={contacts.length} {...actions} />}
          </>
        )}
      </BlurTargetView>

      {/* Pill tab bar, rendered after content so the blur picks it up. Hidden in a chat so it doesn't cover the input. */}
      {!view && <View style={[s.navWrap, { bottom: insets.bottom + 14 }]} pointerEvents="box-none">
        <BlurView
          blurTarget={target}
          blurMethod="dimezisBlurViewSdk31Plus"
          intensity={70}
          tint="light"
          style={s.nav}
        >
          {TABS.map(([key, label, icon]) => {
            const on = tab === key;
            return (
              <Pressable
                key={key}
                onPress={() => setTab(key)}
                style={[s.navBtn, on && s.navBtnOn]}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                accessibilityLabel={label}
              >
                <Ionicons name={on ? icon : `${icon}-outline`} size={22} color={on ? INK : MUTED} />
                <Text style={[s.navLabel, on && { color: INK }]}>{label}</Text>
              </Pressable>
            );
          })}
        </BlurView>
      </View>}

      <Modal
        visible={!!open}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOpenId(null)}
      >
        {open && (
          <Article
            paper={open}
            initialMode={prefs.mode}
            onClose={() => setOpenId(null)}
            onOpenAuthor={() => openAuthor(open.by)}
          />
        )}
      </Modal>

      <Modal
        visible={settingsOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSettingsOpen(false)}
      >
        <FeedSettings prefs={prefs} onChange={setPrefs} onClose={() => setSettingsOpen(false)} />
      </Modal>

      <Modal
        visible={!!sharing}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShareId(null)}
      >
        {sharing && (
          <ShareSheet
            paper={sharing}
            contacts={PEOPLE.filter(p => contacts.includes(p.id))}
            onSend={id => send(id, { paperId: sharing.id })}
            onClose={() => setShareId(null)}
          />
        )}
      </Modal>
    </View>
  );
}

/* ---------- Flöde ---------- */

function Feed({ papers, prefs, contacts, onSettings, ...actions }: {
  papers: Paper[]; prefs: Prefs; contacts: string[]; onSettings: () => void;
} & CardActions) {
  const [chosen, setFilter] = useState('Alla');
  const [query, setQuery] = useState('');
  // A category hidden in settings falls back to Alla
  const filter = prefs.fields.includes(chosen) ? chosen : 'Alla';
  const q = query.toLowerCase();
  const shown = papers.filter(p =>
    (p.by === 'me' || prefs.fields.includes(p.field)) &&
    (filter === 'Alla' || p.field === filter) &&
    (!prefs.contactsOnly || contacts.includes(p.by)) &&
    (!q || [p.title, p.simple, p.authors, p.field, p.journal].join(' ').toLowerCase().includes(q)));
  // Papers are stored newest first, so "Senaste" keeps that order
  if (prefs.sort === 'popular') shown.sort((a, b) => b.likes - a.likes);

  return (
    <FlatList
      data={shown}
      keyExtractor={p => String(p.id)}
      renderItem={({ item }) => <Card paper={item} mode={prefs.mode} {...actions} />}
      contentContainerStyle={s.list}
      keyboardShouldPersistTaps="handled"
      ListHeaderComponent={
        <View>
          <Text style={s.brand}>Fresh <Text style={{ color: INK }}>Ink</Text></Text>
          <Text style={s.sub}>Ny forskning, enkelt förklarad</Text>
          <TextInput
            style={s.search}
            value={query}
            onChangeText={setQuery}
            placeholder="Sök titel, ämne eller forskare"
            placeholderTextColor={MUTED}
            accessibilityLabel="Sök"
            clearButtonMode="while-editing"
          />
          <View style={s.chipRow}>
            <View style={{ flex: 1 }}>
              <Chips options={['Alla', ...prefs.fields]} value={filter} onChange={setFilter} />
            </View>
            <Pressable onPress={onSettings} style={s.settingsBtn} hitSlop={6} accessibilityRole="button" accessibilityLabel="Anpassa flödet">
              <Ionicons name="options-outline" size={20} color={TEXT} />
            </Pressable>
          </View>
        </View>
      }
      ListEmptyComponent={
        <Text style={s.empty}>
          {prefs.contactsOnly ? 'Dina kontakter har inte publicerat något här än' : 'Inga artiklar matchar din sökning'}
        </Text>
      }
      ListFooterComponent={<Text style={s.note}>Prototyp · alla artiklar är påhittad exempeldata</Text>}
    />
  );
}

function Chips({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
      {options.map(o => (
        <Pressable
          key={o}
          onPress={() => onChange(o)}
          style={[s.chip, o === value && s.chipOn]}
          accessibilityRole="button"
          accessibilityState={{ selected: o === value }}
        >
          <Text style={[s.chipText, o === value && { color: '#fff' }]}>{o}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

function Card({ paper: p, mode = 'simple', update, onOpen, onShare }: { paper: Paper; mode?: Mode } & CardActions) {
  const researcher = mode === 'abstract' && !!p.abstract;
  return (
    <View style={s.card}>
      {/* Only the text opens the article, so the action buttons aren't nested inside a button */}
      <Pressable onPress={() => onOpen(p)} accessibilityRole="button">
        <Meta paper={p} />
        <Text style={s.cardTitle}>{p.title}</Text>
        <Text style={s.cardText} numberOfLines={researcher ? 4 : undefined}>{researcher ? p.abstract : p.simple}</Text>
        <Text style={s.authors}>{p.authors} · {p.read} min läsning</Text>
      </Pressable>
      <View style={s.actions}>
        <Action
          icon={p.liked ? 'heart' : 'heart-outline'}
          label={String(p.likes)}
          on={p.liked}
          a11y="Gilla"
          onPress={() => update(p.id, { liked: !p.liked, likes: p.likes + (p.liked ? -1 : 1) })}
        />
        <Action
          icon={p.saved ? 'bookmark' : 'bookmark-outline'}
          label={p.saved ? 'Sparad' : 'Spara'}
          on={p.saved}
          a11y="Spara"
          onPress={() => update(p.id, { saved: !p.saved })}
        />
        <Action icon="share-outline" label="Dela" a11y="Dela" onPress={() => onShare(p)} />
      </View>
    </View>
  );
}

function Action({ icon, label, on, a11y, onPress }: {
  icon: keyof typeof Ionicons.glyphMap; label: string; on?: boolean; a11y: string; onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={s.action} hitSlop={8} accessibilityRole="button" accessibilityLabel={a11y}>
      <Ionicons name={icon} size={19} color={on ? INK : MUTED} />
      <Text style={[s.actionText, on && { color: INK }]}>{label}</Text>
    </Pressable>
  );
}

function Meta({ paper: p }: { paper: Paper }) {
  return (
    <View style={s.meta}>
      <Text style={s.tag}>{p.field}</Text>
      <Text style={s.metaText} numberOfLines={1}>{p.journal} · {p.date}</Text>
    </View>
  );
}

/* ---------- Artikel ---------- */

function Article({ paper: p, initialMode, onClose, onOpenAuthor }: {
  paper: Paper; initialMode: Mode; onClose: () => void; onOpenAuthor: () => void;
}) {
  const [mode, setMode] = useState(initialMode);
  const insets = useSafeAreaInsets();
  const author = p.by === 'me' ? ME : PEOPLE.find(x => x.id === p.by);
  return (
    <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={[s.article, { paddingBottom: insets.bottom + 40 }]}>
      <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button">
        <Text style={s.back}>‹ Tillbaka</Text>
      </Pressable>
      {author && (
        <Pressable style={s.authorRow} onPress={onOpenAuthor} accessibilityRole="button" accessibilityLabel={`Visa profil: ${author.name}`}>
          <Avatar name={author.name} size={36} />
          <View style={{ flex: 1 }}>
            <Text style={s.rowName}>{author.name}</Text>
            <Text style={s.rowSub} numberOfLines={1}>{author.role}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={MUTED} />
        </Pressable>
      )}
      <Meta paper={p} />
      <Text style={s.articleTitle}>{p.title}</Text>
      <Text style={s.authors}>{p.authors}</Text>
      <Segment
        options={[['simple', 'Enkelt förklarat'], ['abstract', 'Abstract']]}
        value={mode}
        onChange={setMode}
      />
      <Text style={s.body}>{mode === 'simple' ? p.simple : p.abstract || 'Inget abstract har lagts till.'}</Text>
      {mode === 'simple' && !!p.why && (
        <View style={s.box}>
          <Text style={s.boxTitle}>Varför spelar det roll?</Text>
          <Text style={s.boxText}>{p.why}</Text>
        </View>
      )}
      <View style={s.linkBtn}>
        <Text style={s.linkText}>Läs originalartikeln{p.doi ? ` · ${p.doi}` : ''} ↗</Text>
      </View>
    </ScrollView>
  );
}

function Segment<T extends string>({ options, value, onChange }: {
  options: [T, string][]; value: T; onChange: (v: T) => void;
}) {
  return (
    <View style={s.seg}>
      {options.map(([key, label]) => (
        <Pressable
          key={key}
          onPress={() => onChange(key)}
          style={[s.segBtn, value === key && s.segOn]}
          accessibilityRole="tab"
          accessibilityState={{ selected: value === key }}
        >
          <Text style={[s.segText, value === key && { color: TEXT, fontWeight: '600' }]}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/* ---------- Publicera ---------- */

function Post({ onPublish }: { onPublish: (p: Paper) => void }) {
  const [title, setTitle] = useState('');
  const [field, setField] = useState(FIELDS[0]);
  const [doi, setDoi] = useState('');
  const [simple, setSimple] = useState('');
  const [abstract, setAbstract] = useState('');

  const submit = () => {
    if (!title.trim() || !simple.trim()) {
      Alert.alert('Fyll i titel och enkel förklaring');
      return;
    }
    onPublish({
      id: Date.now(), field, journal: 'Elin Sandberg', date: 'Nyss', read: 2,
      title: title.trim(), simple: simple.trim(), why: '', abstract: abstract.trim(), doi: doi.trim(),
      by: 'me', authors: ME.name, likes: 0, liked: false, saved: false, mine: true,
    });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.list} keyboardShouldPersistTaps="handled">
        <Text style={s.h1}>Dela forskning</Text>
        <Text style={s.sub}>Publicera en artikel och förklara den enkelt</Text>

        <Field label="Titel">
          <TextInput style={s.input} value={title} onChangeText={setTitle} placeholder="Artikelns titel" placeholderTextColor={MUTED} />
        </Field>
        <Field label="Ämne">
          <Chips options={FIELDS} value={field} onChange={setField} />
        </Field>
        <Field label="DOI eller länk" hint="(valfritt)">
          <TextInput style={s.input} value={doi} onChangeText={setDoi} placeholder="10.1234/…" placeholderTextColor={MUTED} autoCapitalize="none" />
        </Field>
        <Field label="Enkelt förklarat" hint="· för alla">
          <TextInput
            style={[s.input, s.area]} value={simple} onChangeText={setSimple} multiline placeholderTextColor={MUTED}
            placeholder="Vad kom ni fram till, och varför spelar det roll? Skriv som till en vän."
          />
        </Field>
        <Field label="Abstract" hint="· för forskare">
          <TextInput
            style={[s.input, s.area]} value={abstract} onChangeText={setAbstract} multiline
            placeholder="Klistra in artikelns abstract" placeholderTextColor={MUTED}
          />
        </Field>

        <Pressable style={s.primary} onPress={submit} accessibilityRole="button">
          <Text style={s.primaryText}>Publicera</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <View>
      <Text style={s.label}>{label} {hint && <Text style={s.hint}>{hint}</Text>}</Text>
      {children}
    </View>
  );
}

/* ---------- Profil ---------- */

function Profile({ papers, contactCount, ...actions }: { papers: Paper[]; contactCount: number } & CardActions) {
  const [ptab, setPtab] = useState<'saved' | 'mine'>('saved');
  const saved = papers.filter(p => p.saved), mine = papers.filter(p => p.mine);
  const list = ptab === 'saved' ? saved : mine;

  return (
    <FlatList
      data={list}
      keyExtractor={p => String(p.id)}
      renderItem={({ item }) => <Card paper={item} {...actions} />}
      contentContainerStyle={s.list}
      ListHeaderComponent={
        <View>
          <Text style={s.h1}>Profil</Text>
          <View style={s.profile}>
            <Avatar name="Elin Sandberg" size={84} />
            <Text style={[s.name, { marginTop: 12 }]}>Elin Sandberg</Text>
            <Text style={[s.sub, { textAlign: 'center' }]}>Doktorand i neurovetenskap · Uppsala universitet</Text>
            <View style={s.interests}>
              {['Neurovetenskap', 'Psykologi', 'AI'].map(t => <Text key={t} style={s.tag}>{t}</Text>)}
            </View>
          </View>
          <View style={s.stats}>
            <Stat n={mine.length} label="Inlägg" />
            <Stat n={saved.length} label="Sparade" />
            <Stat n={contactCount} label="Kontakter" />
          </View>
          <Segment options={[['saved', 'Sparade'], ['mine', 'Mina inlägg']]} value={ptab} onChange={setPtab} />
        </View>
      }
      ListEmptyComponent={
        <Text style={s.empty}>
          {ptab === 'saved' ? 'Spara artiklar från flödet så hamnar de här' : 'Du har inte publicerat något än'}
        </Text>
      }
    />
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={s.statN}>{n}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

/* ---------- Kontakter ---------- */

function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2);
  return (
    <View style={[s.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      <Text style={[s.avatarText, { fontSize: size * 0.38 }]}>{initials}</Text>
    </View>
  );
}

function Contacts({ contacts, onOpenPerson, onToggle }: {
  contacts: string[]; onOpenPerson: (id: string) => void; onToggle: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const q = query.toLowerCase();
  const match = (p: Person) => !q || [p.name, p.role, ...p.fields].join(' ').toLowerCase().includes(q);
  const mine = PEOPLE.filter(p => contacts.includes(p.id) && match(p));
  const others = PEOPLE.filter(p => !contacts.includes(p.id) && match(p));
  const row = (p: Person) => (
    <PersonRow key={p.id} person={p} isContact={contacts.includes(p.id)}
      onOpen={() => onOpenPerson(p.id)} onAdd={() => onToggle(p.id)} />
  );

  return (
    <ScrollView contentContainerStyle={s.list} keyboardShouldPersistTaps="handled">
      <Text style={s.h1}>Kontakter</Text>
      <Text style={s.sub}>Hitta forskare och andra nyfikna</Text>
      <TextInput
        style={s.search}
        value={query}
        onChangeText={setQuery}
        placeholder="Sök namn, ämne eller universitet"
        placeholderTextColor={MUTED}
        accessibilityLabel="Sök personer"
        clearButtonMode="while-editing"
      />
      {mine.length > 0 && <Text style={s.section}>Dina kontakter</Text>}
      {mine.map(row)}
      {others.length > 0 && <Text style={s.section}>Hitta personer</Text>}
      {others.map(row)}
      {!mine.length && !others.length && <Text style={s.empty}>Ingen matchar din sökning</Text>}
    </ScrollView>
  );
}

function PersonRow({ person: p, isContact, onOpen, onAdd }: {
  person: Person; isContact: boolean; onOpen: () => void; onAdd: () => void;
}) {
  return (
    <View style={s.row}>
      <Pressable style={s.rowMain} onPress={onOpen} accessibilityRole="button">
        <Avatar name={p.name} />
        <View style={{ flex: 1 }}>
          <Text style={s.rowName}>{p.name}</Text>
          <Text style={s.rowSub} numberOfLines={1}>{p.role}</Text>
        </View>
      </Pressable>
      {/* Removing a contact is done from their profile, so a stray tap here can't drop someone */}
      {isContact ? (
        <Ionicons name="checkmark-circle" size={24} color={INK} accessibilityLabel="Kontakt" />
      ) : (
        <Pressable onPress={onAdd} style={s.addBtn} accessibilityRole="button" accessibilityLabel={`Lägg till ${p.name}`}>
          <Text style={s.addText}>Lägg till</Text>
        </Pressable>
      )}
    </View>
  );
}

function PersonView({ person: p, isContact, onBack, onToggle, onMessage, papers, ...actions }: {
  person: Person; isContact: boolean; onBack: () => void; onToggle: () => void; onMessage: () => void; papers: Paper[];
} & CardActions) {
  return (
    <ScrollView contentContainerStyle={s.list}>
      <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button">
        <Text style={s.back}>‹ Tillbaka</Text>
      </Pressable>
      <View style={s.profile}>
        <Avatar name={p.name} size={84} />
        <Text style={[s.name, { marginTop: 12 }]}>{p.name}</Text>
        <Text style={[s.sub, { textAlign: 'center' }]}>{p.role}</Text>
        <View style={s.interests}>
          {p.fields.map(f => <Text key={f} style={s.tag}>{f}</Text>)}
        </View>
      </View>
      <Text style={s.bio}>{p.bio}</Text>
      <View style={s.btnRow}>
        <Pressable style={[s.btn, isContact ? s.btnGhost : s.btnInk]} onPress={onToggle} accessibilityRole="button">
          <Text style={isContact ? s.btnGhostText : s.btnInkText}>{isContact ? 'Ta bort kontakt' : 'Lägg till kontakt'}</Text>
        </Pressable>
        <Pressable style={[s.btn, s.btnGhost]} onPress={onMessage} accessibilityRole="button">
          <Text style={s.btnGhostText}>Meddelande</Text>
        </Pressable>
      </View>
      <Text style={s.section}>Publicerat</Text>
      {papers.map(x => <Card key={x.id} paper={x} {...actions} />)}
      {!papers.length && <Text style={s.empty}>{p.name.split(' ')[0]} har inte publicerat något än</Text>}
    </ScrollView>
  );
}

/* ---------- Anpassa flödet ---------- */

function FeedSettings({ prefs, onChange, onClose }: {
  prefs: Prefs; onChange: (p: Prefs) => void; onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const set = (change: Partial<Prefs>) => onChange({ ...prefs, ...change });
  const toggleField = (f: string) => {
    if (!prefs.fields.includes(f)) set({ fields: FIELDS.filter(x => x === f || prefs.fields.includes(x)) });
    // At least one category must stay on, or the feed would be empty
    else if (prefs.fields.length > 1) set({ fields: prefs.fields.filter(x => x !== f) });
  };

  return (
    <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={[s.article, { paddingBottom: insets.bottom + 40 }]}>
      <View style={s.sheetHead}>
        <Text style={s.h1}>Anpassa flödet</Text>
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button">
          <Text style={[s.back, { marginBottom: 0 }]}>Klar</Text>
        </Pressable>
      </View>

      <Text style={s.section}>Sortera</Text>
      <Segment options={[['latest', 'Senaste'], ['popular', 'Populärast']]} value={prefs.sort} onChange={sort => set({ sort })} />

      <Text style={s.section}>Läsläge</Text>
      <Segment options={[['simple', 'Enkelt förklarat'], ['abstract', 'Forskare']]} value={prefs.mode} onChange={mode => set({ mode })} />
      <Text style={s.hint}>
        {prefs.mode === 'simple' ? 'Visar enkla sammanfattningar för alla.' : 'Visar abstract direkt i flödet och i artiklar.'}
      </Text>

      <View style={s.switchRow}>
        <View style={{ flex: 1 }}>
          <Text style={s.rowName}>Bara från mina kontakter</Text>
          <Text style={s.rowSub}>Visa bara artiklar som dina kontakter har publicerat</Text>
        </View>
        <Switch
          value={prefs.contactsOnly}
          onValueChange={contactsOnly => set({ contactsOnly })}
          trackColor={{ true: INK }}
          accessibilityLabel="Bara från mina kontakter"
        />
      </View>

      <Text style={s.section}>Kategorier i flödet</Text>
      <Text style={s.hint}>Välj vilka ämnen du vill se.</Text>
      <View style={s.fieldGrid}>
        {FIELDS.map(f => {
          const on = prefs.fields.includes(f);
          return (
            <Pressable
              key={f}
              onPress={() => toggleField(f)}
              style={[s.chip, on && s.chipOn]}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
            >
              <Text style={[s.chipText, on && { color: '#fff' }]}>{on ? '✓ ' : ''}{f}</Text>
            </Pressable>
          );
        })}
      </View>

      <Pressable style={s.linkBtn} onPress={() => onChange(DEFAULT_PREFS)} accessibilityRole="button">
        <Text style={s.linkText}>Återställ</Text>
      </Pressable>
    </ScrollView>
  );
}

/* ---------- Chatt ---------- */

function Messages({ chats, papers, onOpenChat }: {
  chats: Record<string, Message[]>; papers: Paper[]; onOpenChat: (id: string) => void;
}) {
  const rows = Object.entries(chats)
    .filter(([id, m]) => m.length && PEOPLE.some(p => p.id === id))
    .map(([id, m]) => ({ person: PEOPLE.find(p => p.id === id)!, last: m[m.length - 1] }))
    .sort((a, b) => b.last.at - a.last.at);

  return (
    <ScrollView contentContainerStyle={s.list}>
      <Text style={s.h1}>Chatt</Text>
      <Text style={s.sub}>Dina samtal</Text>
      {rows.map(({ person: p, last }) => {
        const paper = papers.find(x => x.id === last.paperId);
        const preview = last.text || (paper ? `Delade: ${paper.title}` : '');
        return (
          <Pressable key={p.id} style={s.row} onPress={() => onOpenChat(p.id)} accessibilityRole="button">
            <Avatar name={p.name} />
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={s.rowName}>{p.name}</Text>
                <Text style={s.rowSub}>{time(last.at)}</Text>
              </View>
              <Text style={s.rowSub} numberOfLines={1}>{last.from === 'me' ? 'Du: ' : ''}{preview}</Text>
            </View>
          </Pressable>
        );
      })}
      {!rows.length && <Text style={s.empty}>Inga samtal än. Öppna en kontakt och skriv ett meddelande.</Text>}
    </ScrollView>
  );
}

function ChatView({ person: p, messages, papers, onBack, onSend, onOpenPaper, onOpenPerson }: {
  person: Person; messages: Message[]; papers: Paper[]; onBack: () => void;
  onSend: (text: string) => void; onOpenPaper: (id: number) => void; onOpenPerson: () => void;
}) {
  const [text, setText] = useState('');
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const insets = useSafeAreaInsets();
  const submit = () => {
    if (!text.trim()) return;
    onSend(text.trim());
    setText('');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={s.chatHead}>
        <Pressable onPress={onBack} hitSlop={10} accessibilityRole="button" accessibilityLabel="Tillbaka">
          <Ionicons name="chevron-back" size={26} color={INK} />
        </Pressable>
        <Pressable style={s.rowMain} onPress={onOpenPerson} accessibilityRole="button">
          <Avatar name={p.name} size={36} />
          <View style={{ flex: 1 }}>
            <Text style={s.rowName}>{p.name}</Text>
            <Text style={s.rowSub} numberOfLines={1}>{p.role}</Text>
          </View>
        </Pressable>
      </View>

      <ScrollView
        ref={scroll}
        style={{ flex: 1 }}
        contentContainerStyle={s.chatBody}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        keyboardShouldPersistTaps="handled"
      >
        {!messages.length && <Text style={s.empty}>Säg hej till {p.name.split(' ')[0]}!</Text>}
        {messages.map((m, i) => {
          const mine = m.from === 'me';
          const paper = papers.find(x => x.id === m.paperId);
          return (
            <View key={i} style={[s.bubbleWrap, mine && { alignItems: 'flex-end' }]}>
              {paper && (
                <Pressable onPress={() => onOpenPaper(paper.id)} style={s.paperBubble} accessibilityRole="button">
                  <Text style={[s.tag, { alignSelf: 'flex-start' }]}>{paper.field}</Text>
                  <Text style={s.paperTitle}>{paper.title}</Text>
                  <Text style={s.rowSub}>Tryck för att läsa</Text>
                </Pressable>
              )}
              {!!m.text && (
                <View style={[s.bubble, mine ? s.bubbleMe : s.bubbleThem]}>
                  <Text style={[s.bubbleText, mine && { color: '#fff' }]}>{m.text}</Text>
                </View>
              )}
              <Text style={s.bubbleTime}>{time(m.at)}</Text>
            </View>
          );
        })}
      </ScrollView>

      <View style={[s.composer, { paddingBottom: insets.bottom + 8 }]}>
        <TextInput
          style={s.composerInput}
          value={text}
          onChangeText={setText}
          placeholder="Skriv ett meddelande"
          placeholderTextColor={MUTED}
          multiline
          accessibilityLabel="Meddelande"
        />
        <Pressable
          onPress={submit}
          disabled={!text.trim()}
          style={[s.sendBtn, !text.trim() && { opacity: 0.4 }]}
          accessibilityRole="button"
          accessibilityLabel="Skicka"
        >
          <Ionicons name="arrow-up" size={20} color="#fff" />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function ShareSheet({ paper, contacts, onSend, onClose }: {
  paper: Paper; contacts: Person[]; onSend: (id: string) => void; onClose: () => void;
}) {
  const [sent, setSent] = useState<string[]>([]);
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={{ backgroundColor: '#fff' }} contentContainerStyle={[s.article, { paddingBottom: insets.bottom + 40 }]}>
      <View style={s.sheetHead}>
        <Text style={s.h1}>Skicka till</Text>
        <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button">
          <Text style={[s.back, { marginBottom: 0 }]}>Klar</Text>
        </Pressable>
      </View>
      <View style={[s.paperBubble, { maxWidth: '100%', marginBottom: 8 }]}>
        <Text style={[s.tag, { alignSelf: 'flex-start' }]}>{paper.field}</Text>
        <Text style={s.paperTitle}>{paper.title}</Text>
      </View>

      {contacts.map(p => {
        const done = sent.includes(p.id);
        return (
          <View key={p.id} style={s.row}>
            <View style={s.rowMain}>
              <Avatar name={p.name} />
              <View style={{ flex: 1 }}>
                <Text style={s.rowName}>{p.name}</Text>
                <Text style={s.rowSub} numberOfLines={1}>{p.role}</Text>
              </View>
            </View>
            <Pressable
              disabled={done}
              onPress={() => { onSend(p.id); setSent(x => [...x, p.id]); }}
              style={[s.addBtn, done && s.addBtnDone]}
              accessibilityRole="button"
              accessibilityLabel={done ? `Skickat till ${p.name}` : `Skicka till ${p.name}`}
            >
              <Text style={[s.addText, done && { color: INK }]}>{done ? 'Skickat' : 'Skicka'}</Text>
            </Pressable>
          </View>
        );
      })}
      {!contacts.length && <Text style={s.empty}>Lägg till kontakter för att kunna skicka artiklar till dem.</Text>}

      <Pressable style={[s.linkBtn, s.shareOut]} onPress={() => Share.share({ message: paper.title })} accessibilityRole="button">
        <Ionicons name="share-outline" size={18} color={TEXT} />
        <Text style={s.linkText}>Dela utanför appen</Text>
      </Pressable>
    </ScrollView>
  );
}

/* ---------- Styles ---------- */

const s = StyleSheet.create({
  list: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 130 },
  brand: { fontFamily: SERIF, fontSize: 30, fontWeight: '700', color: TEXT, letterSpacing: -0.5 },
  h1: { fontFamily: SERIF, fontSize: 28, fontWeight: '700', color: TEXT },
  sub: { color: MUTED, fontSize: 13, marginTop: 2, marginBottom: 12 },
  search: { borderWidth: 1, borderColor: LINE, backgroundColor: '#f7f8fa', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 11, fontSize: 15, color: TEXT },
  chips: { gap: 8, paddingVertical: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1, borderColor: LINE },
  chipOn: { backgroundColor: TEXT, borderColor: TEXT },
  chipText: { fontSize: 13, color: MUTED },

  card: { paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: LINE },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tag: { color: INK, backgroundColor: INK_SOFT, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, fontSize: 12, fontWeight: '600', overflow: 'hidden' },
  metaText: { fontSize: 12, color: MUTED, flexShrink: 1 },
  cardTitle: { fontFamily: SERIF, fontSize: 20, lineHeight: 25, fontWeight: '700', color: TEXT, marginTop: 10, marginBottom: 8 },
  cardText: { fontSize: 15, lineHeight: 22, color: '#3a3f4a' },
  authors: { fontSize: 12, color: MUTED, marginTop: 10 },
  actions: { flexDirection: 'row', gap: 20, marginTop: 12 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionText: { fontSize: 13, color: MUTED },
  empty: { color: MUTED, textAlign: 'center', paddingVertical: 48, fontSize: 14 },
  note: { fontSize: 11, color: MUTED, textAlign: 'center', paddingTop: 18 },

  article: { paddingHorizontal: 20, paddingTop: 24 },
  back: { fontSize: 16, color: INK, marginBottom: 18 },
  articleTitle: { fontFamily: SERIF, fontSize: 26, lineHeight: 31, fontWeight: '700', color: TEXT, marginTop: 12 },
  seg: { flexDirection: 'row', backgroundColor: '#f2f3f6', borderRadius: 10, padding: 3, marginVertical: 18 },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  segOn: { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  segText: { fontSize: 14, color: MUTED },
  body: { fontSize: 16, lineHeight: 26, color: '#2a2e36' },
  box: { backgroundColor: INK_SOFT, borderRadius: 14, padding: 16, marginTop: 18 },
  boxTitle: { color: INK, fontWeight: '700', marginBottom: 4 },
  boxText: { fontSize: 14, lineHeight: 21, color: TEXT },
  linkBtn: { marginTop: 22, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: LINE, alignItems: 'center' },
  linkText: { fontSize: 14, color: TEXT },

  label: { fontSize: 13, fontWeight: '600', color: TEXT, marginTop: 18, marginBottom: 6 },
  hint: { fontWeight: '400', color: MUTED },
  input: { borderWidth: 1, borderColor: LINE, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: TEXT },
  area: { minHeight: 100, textAlignVertical: 'top' },
  primary: { marginTop: 24, padding: 15, borderRadius: 14, backgroundColor: INK, alignItems: 'center' },
  primaryText: { color: '#fff', fontWeight: '600', fontSize: 16 },

  profile: { alignItems: 'center', paddingTop: 16 },
  avatar: { backgroundColor: INK, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontFamily: SERIF, fontSize: 32 },
  name: { fontSize: 20, fontWeight: '700', color: TEXT },
  interests: { flexDirection: 'row', gap: 6, marginTop: 2 },
  stats: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 16, borderTopWidth: 1, borderBottomWidth: 1, borderColor: LINE, marginTop: 16 },
  statN: { fontSize: 18, fontWeight: '700', color: TEXT },
  statLabel: { fontSize: 12, color: MUTED },

  section: { fontSize: 12, fontWeight: '700', color: MUTED, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 22, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: LINE },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowName: { fontSize: 15, fontWeight: '600', color: TEXT },
  rowSub: { fontSize: 13, color: MUTED, marginTop: 2 },
  addBtn: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, backgroundColor: INK },
  addBtnDone: { backgroundColor: INK_SOFT },
  addText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  bio: { fontSize: 15, lineHeight: 22, color: '#3a3f4a', textAlign: 'center', marginTop: 18 },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 22 },
  btn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center', borderWidth: 1 },
  btnInk: { backgroundColor: INK, borderColor: INK },
  btnGhost: { backgroundColor: '#fff', borderColor: LINE },
  btnInkText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  btnGhostText: { color: TEXT, fontWeight: '600', fontSize: 15 },

  chatHead: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: LINE },
  chatBody: { padding: 16, gap: 12 },
  bubbleWrap: { alignItems: 'flex-start', gap: 4 },
  bubble: { maxWidth: '80%', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18 },
  bubbleMe: { backgroundColor: INK, borderBottomRightRadius: 4 },
  bubbleThem: { backgroundColor: '#f2f3f6', borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 15, lineHeight: 21, color: TEXT },
  bubbleTime: { fontSize: 11, color: MUTED, marginHorizontal: 4 },
  paperBubble: { maxWidth: '80%', borderWidth: 1, borderColor: LINE, borderRadius: 16, padding: 12, gap: 6, backgroundColor: '#fff' },
  paperTitle: { fontFamily: SERIF, fontSize: 16, lineHeight: 21, fontWeight: '700', color: TEXT },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: LINE, backgroundColor: '#fff' },
  composerInput: { flex: 1, maxHeight: 120, borderWidth: 1, borderColor: LINE, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 9, fontSize: 15, color: TEXT },
  sendBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: INK, alignItems: 'center', justifyContent: 'center' },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  shareOut: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  settingsBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: LINE, alignItems: 'center', justifyContent: 'center' },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, marginBottom: 14, borderBottomWidth: 1, borderBottomColor: LINE },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 22 },
  fieldGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },

  navWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  nav: {
    flexDirection: 'row', gap: 4, padding: 6, borderRadius: 999, overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: 1, borderColor: 'rgba(0,0,0,0.06)',
  },
  navBtn: { width: 64, alignItems: 'center', gap: 2, paddingTop: 8, paddingBottom: 6, borderRadius: 999 },
  navBtnOn: { backgroundColor: 'rgba(31,63,209,0.10)' },
  navLabel: { fontSize: 10, color: MUTED },
});
