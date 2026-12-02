import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
type Lead = {
  id:string;
  name:string;
  email:string;
};
import { io } from 'socket.io-client';

const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');

export default function HomeScreen() {

const [leads,setLeads]=useState<Lead[]>([]);
const [name,setName]=useState('');//
const [email,setEmail]=useState('');
const [errorMessage,setErrorMessage]=useState('');
const activeRequest = useRef<AbortController | null>(null);

const nextLeadId = useRef(1);
const canAddLead = Boolean(API_URL) && name.trim() !== '' && email.trim() !== '';



const loadLeads = useCallback(async () => {
   if (!API_URL) {
    setErrorMessage('API URL is not set. Please check your environment variables.');
    return;
   }

   activeRequest.current?.abort();
   const controller = new AbortController();
   activeRequest.current = controller;

   try {
    const response = await fetch(`${API_URL}/leads`, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Failed to load leads (${response.status})`);
    }
    const loadedLeads: Lead[] = await response.json();
console.log('GET /leads response:', loadedLeads);
setLeads(loadedLeads);
    setLeads(loadedLeads);
    setErrorMessage('');
   } catch (error) {
    if (!(error instanceof Error && error.name === 'AbortError')) {
      setErrorMessage(error instanceof Error ? error.message : 'Failed to load leads.');
    }
   } finally {
    if (activeRequest.current === controller) {
      activeRequest.current = null;
    }
   }
}, []);

useEffect(() => {
  void loadLeads();
  return () => activeRequest.current?.abort();
}, [loadLeads]);

useEffect(() => {
  if (!API_URL) return;

  const socket = io(API_URL);

  socket.on('connect', () => {
    console.log('Frontend socket connected:', socket.id);
  });

  socket.on('connect_error', (error) => {
    console.error('Frontend socket connection error:', error.message);
  });

  socket.on('disconnect', () => {
    console.log('Frontend socket disconnected:', socket.id);
  });

  socket.on('lead:created', (newLead) => {
    console.log('Live lead received:', newLead);
    void loadLeads();
  });

  return () => {
    socket.disconnect();
  };
}, [loadLeads]);
function deleteLead(id: string) {
  setLeads((previousLeads) => previousLeads.filter((lead) => lead.id !== id));
}
  
function addLead() {
  if (!canAddLead) return;

  const newLead: Lead = {
    id: `local-${nextLeadId.current}`,
    name: name.trim(),
    email: email.trim(),
  };

  nextLeadId.current += 1;
  setLeads((previousLeads) => [...previousLeads, newLead]);

  setName('');
  setEmail('');
}


  return (
  <FlatList
    style={styles.screen}
    contentContainerStyle={styles.content}
    data={leads}
    keyExtractor={(lead) => lead.id}
    keyboardShouldPersistTaps="handled"
    ListHeaderComponent={
      <View>
        <Text style={styles.title}>Lead Manager</Text>
        <Text style={styles.subtitle}>Meta Lead Ads Dashboard</Text>
        {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.label}>Total Leads</Text>
          <Text style={styles.count}>{leads.length}</Text>
        </View>

        <TextInput
          style={styles.card}
          accessibilityLabel="Customer name"
          placeholder="Customer name"
          value={name}
          onChangeText={setName}
        />

        <TextInput
          style={styles.card}
          accessibilityLabel="Email address"
          placeholder="Email address"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <Pressable
          accessibilityRole="button"
          onPress={addLead}
          disabled={!canAddLead}
          style={[styles.button, !canAddLead && { opacity: 0.5 }]}
        >
          <Text style={styles.buttonText}>Add Lead</Text>
        </Pressable>

        <Text style={styles.heading}>Recent Leads</Text>
      </View>
    }
    ListEmptyComponent={
      <View style={styles.empty}>
        <Text style={styles.icon}>👥</Text>
        <Text style={styles.heading}>No leads yet</Text>
        <Text style={styles.subtitle}>Waiting for new leads...</Text>
      </View>
    }
    renderItem={({ item }) => (
      <View style={styles.card}>
        <Text style={styles.heading}>{item.name}</Text>
        <Text style={styles.subtitle}>{item.email}</Text>

        <Pressable
          accessibilityRole="button"
          onPress={() => deleteLead(item.id)}
          style={{ alignSelf: 'flex-start', paddingVertical: 8 }}
        >
          <Text style={{ color: '#b91c1c' }}>Delete</Text>
        </Pressable>
      </View>
    )}
  />
);
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f5f7f9' },
  content: { paddingHorizontal: 16, paddingTop: 32, paddingBottom: 24 },
  title: { fontSize: 24, fontWeight: '700', color: '#010202' },
  subtitle: { fontSize: 14, color: '#606368', marginTop: 8 },
  error: { color: '#b91c1c', marginTop: 8 },
  card: {
    marginVertical: 14,
    padding: 12,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#dce4ef',
    borderRadius: 12,
  },
  button: {
  alignSelf: 'flex-start',
  backgroundColor: '#2563ff',
  paddingHorizontal: 14,
  paddingVertical: 10,
  borderRadius: 8,
  marginVertical: 12,
},
buttonText: {
  color: '#fff',
  fontWeight: '600',
},
  label: { color: '#627493', fontSize: 14 },
  count: { color: '#2563ff', fontSize: 24, fontWeight: '600', marginTop: 8 },
  heading: { fontSize: 15, fontWeight: '600', color: '#000000' },
  empty: { alignItems: 'center', marginTop: 32 },
  icon: { fontSize: 25, marginBottom: 8 },
});
  
