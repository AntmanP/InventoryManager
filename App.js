import * as React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import HomeScreen from "./screens/HomeScreen";
import AddItemScreen from "./screens/AddItemScreen";
import EditItemScreen from "./screens/EditItemScreen";
import { AppRegistry } from 'react-native';

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator>
        <Stack.Screen name="Inventory" component={HomeScreen} />
        <Stack.Screen name="AddItem" component={AddItemScreen} options={{ title: "Add New Item" }} />
        <Stack.Screen name="EditItem" component={EditItemScreen} options={{ title: "Edit Item" }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

AppRegistry.registerComponent('main', () => App);
