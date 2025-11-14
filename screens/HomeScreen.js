import React, { useEffect, useState, useCallback } from "react";
import { View, TextInput, FlatList, Text, TouchableOpacity, Image, StyleSheet } from "react-native";
import { getItems } from "../api/api";
import { useFocusEffect } from "@react-navigation/native";

export default function HomeScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");

  const fetchItems = async () => {
    try {
      const data = await getItems(query);
      setItems(data);
    } catch (error) {
      console.error("Error fetching items:", error);
    }
  };

  // Helper function to construct proper image URL
  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    let filename = imageUrl;
    if (imageUrl.includes('\\') || imageUrl.includes('/')) {
      filename = imageUrl.split(/[\\\/]/).pop();
    }
    return `http://10.0.0.162:5000/uploads/${filename}`;
  };

  // Fetch items when query changes
  useEffect(() => {
    fetchItems();
  }, [query]);

  // Fetch items every time the screen comes into focus
  useFocusEffect(
    useCallback(() => {
      fetchItems();
    }, [query])
  );

  return (
    <View style={styles.container}>
      {/* Enhanced Search Bar */}
      <TextInput
        placeholder="🔍 Search items..."
        value={query}
        onChangeText={setQuery}
        style={styles.search}
        placeholderTextColor="#888"
      />

      {/* Enhanced Item List */}
      <FlatList
        data={items}
        keyExtractor={(item) => item._id}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => navigation.navigate("EditItem", { item })}
            style={styles.card}
            activeOpacity={0.7}
          >
            {item.imageUrl ? (
              <Image 
                source={{ uri: getImageUrl(item.imageUrl) }} 
                style={styles.image}
                onError={(error) => console.log('Image load error:', error.nativeEvent.error)}
              />
            ) : (
              <View style={[styles.image, styles.placeholder]}>
                <Text style={styles.placeholderText}>📦</Text>
              </View>
            )}
            <View style={styles.itemInfo}>
              <Text style={styles.title}>{item.name}</Text>
              <Text style={styles.detail}>Quantity: {item.quantity}</Text>
              <Text style={styles.detail}>Location: {item.location}</Text>
            </View>
            <View style={styles.arrow}>
              <Text style={styles.arrowText}>›</Text>
            </View>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.listContainer}
      />

      {/* Enhanced Add Button */}
      <TouchableOpacity 
        style={styles.addButton} 
        onPress={() => navigation.navigate("AddItem")}
        activeOpacity={0.8}
      >
        <Text style={styles.addText}>＋ Add New Item</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    padding: 20, 
    backgroundColor: "#f5f5f5" 
  },
  search: { 
    borderWidth: 2, 
    borderColor: "#007AFF", 
    padding: 15, 
    borderRadius: 12, 
    marginBottom: 20, 
    backgroundColor: "#fff",
    fontSize: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  listContainer: {
    paddingBottom: 20,
  },
  card: { 
    flexDirection: "row", 
    padding: 20, 
    marginVertical: 8, 
    backgroundColor: "#fff", 
    borderRadius: 15,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
    borderLeftWidth: 4,
    borderLeftColor: "#007AFF",
  },
  image: { 
    width: 80, 
    height: 80, 
    marginRight: 15, 
    borderRadius: 12 
  },
  placeholder: { 
    backgroundColor: "#e0e0e0",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    fontSize: 30,
  },
  itemInfo: {
    flex: 1,
  },
  title: { 
    fontWeight: "bold", 
    fontSize: 20, 
    marginBottom: 8,
    color: "#333",
  },
  detail: {
    fontSize: 16,
    color: "#666",
    marginBottom: 4,
  },
  arrow: {
    justifyContent: "center",
    alignItems: "center",
  },
  arrowText: {
    fontSize: 24,
    color: "#007AFF",
    fontWeight: "bold",
  },
  addButton: { 
    backgroundColor: "#007AFF", 
    padding: 20, 
    borderRadius: 15, 
    alignItems: "center", 
    marginTop: 20,
    shadowColor: "#007AFF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  addText: { 
    color: "#fff", 
    fontWeight: "bold", 
    fontSize: 20,
  },
});