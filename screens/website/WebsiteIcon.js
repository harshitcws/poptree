import createIconSet from "@expo/vector-icons/createIconSet";
import glyphMap from "@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json";

// Keep the font outside generated node_modules paths, which Vercel excludes.
export default createIconSet(
  glyphMap,
  "PopWoodIonicons",
  require("../../assets/fonts/Ionicons.ttf"),
);
