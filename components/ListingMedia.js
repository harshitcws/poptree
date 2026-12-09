import React from "react";

import {
  Image,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";
import {
  useVideoPlayer,
  VideoView,
} from "expo-video";

function VideoMedia({
  uri,
  style,
  nativeControls,
}) {
  const player = useVideoPlayer(uri, (videoPlayer) => {
    videoPlayer.loop = false;
  });

  return (
    <VideoView
      player={player}
      style={style}
      contentFit="cover"
      nativeControls={nativeControls}
      allowsFullscreen={nativeControls}
      surfaceType="textureView"
    />
  );
}

export function resolveListingMedia({
  item,
  uri,
  mediaType,
  contentType,
}) {
  const resolvedUri =
    uri || item?.mediaUrl || item?.imageUrl || "";
  const resolvedContentType =
    contentType || item?.mediaContentType || "";
  const resolvedMediaType =
    mediaType ||
    item?.mediaType ||
    (resolvedContentType.startsWith("video/")
      ? "video"
      : "image");

  return {
    uri: resolvedUri,
    mediaType: resolvedMediaType,
  };
}

export default function ListingMedia({
  item,
  uri,
  mediaType,
  contentType,
  style,
  nativeControls = false,
  placeholder = "No media added",
}) {
  const resolved = resolveListingMedia({
    item,
    uri,
    mediaType,
    contentType,
  });

  if (!resolved.uri) {
    return (
      <View style={[styles.placeholder, style]}>
        <Ionicons
          name="images-outline"
          size={28}
          color="#166534"
        />
        <Text style={styles.placeholderText}>
          {placeholder}
        </Text>
      </View>
    );
  }

  if (resolved.mediaType === "video") {
    return (
      <VideoMedia
        uri={resolved.uri}
        style={style}
        nativeControls={nativeControls}
      />
    );
  }

  return (
    <Image
      source={{ uri: resolved.uri }}
      style={style}
      resizeMode="cover"
    />
  );
}

const styles = StyleSheet.create({
  placeholder: {
    minHeight: 150,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#dcfce7",
  },
  placeholderText: {
    color: "#166534",
    fontWeight: "700",
    marginTop: 8,
  },
});