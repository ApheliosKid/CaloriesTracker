import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, ActivityIndicator} from 'react-native';
import { SafeAreaView} from 'react-native-safe-area-context';

const BACKEND_URL = process.env.EXPO_PUBLIC_API_URL 
  ? process.env.EXPO_PUBLIC_API_URL.replace(/\/analyze-photo$/, '') 
  : 'https://caloriestracker-2ise.onrender.com';

  interface CatalogItem{
    id: number;
    food_name: string;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
  }

  export default function CatalogScreen() {
    const [catalog, setCatalog] = useState<CatalogItem[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchCatalog = async () => {
        try{
            setLoading(true);
            const res = await fetch(`${BACKEND_URL}/catalog`);
            if (res.ok){
                const data = await res.json();
                setCatalog(data);
            }
        } catch (err){
            console.error('Eroare la incarcare catalog:', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCatalog();
    }, []);
return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Arhivă Scanări 🔍</Text>
      {loading ? (
        <ActivityIndicator size="large" color="#10B981" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={catalog}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.header}>
                <Text style={styles.name}>{item.food_name}</Text>
                <Text style={styles.calories}>{item.calories} kcal</Text>
              </View>
              <Text style={styles.macros}>
                Prot: {item.protein_g}g | Carb: {item.carbs_g}g | Fat: {item.fat_g}g
              </Text>
            </View>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>Nu ai nicio scanare înregistrată încă.</Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB', padding: 20 },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 15, color: '#111827' },
  card: { backgroundColor: '#FFF', padding: 15, borderRadius: 12, marginBottom: 10, elevation: 2 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  name: { fontSize: 16, fontWeight: 'bold', color: '#1F2937', textTransform: 'capitalize' },
  calories: { fontSize: 15, fontWeight: '700', color: '#10B981' },
  macros: { fontSize: 13, color: '#6B7280' },
  empty: { textAlign: 'center', color: '#9CA3AF', marginTop: 30 },
});