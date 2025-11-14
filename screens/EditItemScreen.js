import React, { useState } from "react";
import { View, TextInput, TouchableOpacity, Image, StyleSheet, Alert, Text } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { updateItem, deleteItem } from "../api/api";

export default function EditItemScreen({ route, navigation }) {
  const { item } = route.params;
  
  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    let filename = imageUrl;
    if (imageUrl.includes('\\') || imageUrl.includes('/')) {
      filename = imageUrl.split(/[\\\/]/).pop();
    }
    return `http://10.0.0.162:5000/uploads/${filename}`;
  };

  const [form, setForm] = useState({
    name: item.name,
    quantity: item.quantity.toString(),
    image: getImageUrl(item.imageUrl),
  });

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Sorry, we need camera roll permissions to pick images.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.5,
        allowsEditing: true,
        aspect: [1, 1],
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setForm({ ...form, image: result.assets[0].uri });
      }
    } catch (error) {
      console.error("Error picking image:", error);
      Alert.alert("Error", "Failed to pick image");
    }
  };

  const removeImage = () => {
    setForm({ ...form, image: null });
  };

  const handleUpdate = async () => {
    try {
      await updateItem(item._id, { ...form, quantity: parseInt(form.quantity) });
      Alert.alert("Success", "Item updated successfully!");
      navigation.goBack();
    } catch (error) {
      console.error("Error updating item:", error);
      Alert.alert("Error", `Failed to update item: ${error.message}`);
    }
  };

  const handleDelete = async () => {
    Alert.alert(
      "Delete Item",
      "Are you sure you want to delete this item?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            try {
              await deleteItem(item._id);
              Alert.alert("Success", "Item deleted successfully!");
              navigation.goBack();
            } catch (error) {
              console.error("Error deleting item:", error);
              Alert.alert("Error", `Failed to delete item: ${error.message}`);
            }
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Edit Item</Text>
      
      <TextInput 
        value={form.name} 
        style={styles.input} 
        onChangeText={(t) => setForm({ ...form, name: t })}
        placeholderTextColor="#888"
        placeholder="Item name"
      />
      
      <TextInput 
        value={form.quantity} 
        keyboardType="numeric" 
        style={styles.input} 
        onChangeText={(t) => setForm({ ...form, quantity: t })}
        placeholderTextColor="#888"
        placeholder="Quantity"
      />

      <Text style={styles.optionalLabel}>Optional Image:</Text>
      
      {form.image && (
        <Image 
          source={{ uri: form.image }} 
          style={styles.preview}
          onError={(error) => console.log('Image load error:', error.nativeEvent.error)}
        />
      )}
      
      {!form.image ? (
        <TouchableOpacity style={styles.addImageButton} onPress={pickImage}>
          <Text style={styles.buttonText}>📷 Add Image</Text>
        </TouchableOpacity>
      ) : (
        <TouchableOpacity style={styles.removeImageButton} onPress={removeImage}>
          <Text style={styles.removeImageText}>❌ Remove Image</Text>
        </TouchableOpacity>
      )}
      
      <TouchableOpacity style={styles.updateButton} onPress={handleUpdate}>
        <Text style={styles.updateText}>✓ Save Changes</Text>
      </TouchableOpacity>
      
      <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
        <Text style={styles.deleteText}>🗑️ Delete Item</Text>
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
  header: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 30,
    color: "#333",
  },
  input: { 
    borderWidth: 2, 
    borderColor: "#ddd", 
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
  optionalLabel: {
    fontSize: 16,
    color: "#666",
    marginBottom: 15,
    fontStyle: "italic",
  },
  preview: { 
    width: 150, 
    height: 150, 
    marginBottom: 15, 
    borderRadius: 12,
    alignSelf: "center",
  },
  addImageButton: {
    backgroundColor: "#6c757d",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  removeImageButton: {
    backgroundColor: "#dc3545",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#dc3545",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 4,
  },
  removeImageText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 18,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 18,
  },
  updateButton: {
    backgroundColor: "#007AFF",
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 15,
    shadowColor: "#007AFF",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  updateText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 20,
  },
  deleteButton: {
    backgroundColor: "#dc3545",
    padding: 20,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#dc3545",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  deleteText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 20,
  },
});