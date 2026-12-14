// ---------------------------------------------------------------------------
// ArbeitsunterlagenScreen.js — Arbeitsauftrag und Abnahme je Baustelle,
// nur lesen und öffnen. Die Zentrale legt das Blatt (ohne Preise, ohne
// Telefon, nur Name und Ort) beim Annehmen eines Angebots selbst ab.
// Eigene Sammlung "arbeitsunterlagen", weil "dokumente" nur der Inhaber lesen
// darf (Firestore-Regel); hier lesen auch zugewiesene Mitarbeiter.
// ---------------------------------------------------------------------------

import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Linking } from "react-native";
import Alert from "../util/dialog";
import { SafeAreaView } from "react-native-safe-area-context";
import { collection, onSnapshot } from "firebase/firestore";

import { db } from "../firebase";
import { farben, schrift, groessen } from "../theme";
import Karte from "../components/Karte";
import Knopf from "../components/Knopf";
import Leerzustand from "../components/Leerzustand";
import Ladeanzeige from "../components/Ladeanzeige";
import Fehlerkasten from "../components/Fehlerkasten";
import { datumDe } from "../util/format";
import fehlerText from "../util/fehler";

export default function ArbeitsunterlagenScreen({ route, navigation }) {
  const { baustelleId } = route.params || {};

  useEffect(() => {
    if (!baustelleId) navigation.replace("Baustellen");
  }, [baustelleId]);
  if (!baustelleId) return null;

  const [unterlagen, setUnterlagen] = useState([]);
  const [laedt, setLaedt] = useState(true);
  const [fehler, setFehler] = useState("");

  useEffect(() => {
    const stop = onSnapshot(
      collection(db, "baustellen", baustelleId, "arbeitsunterlagen"),
      (snap) => {
        const liste = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        liste.sort((a, b) => (b.hochgeladenAm?.seconds || 0) - (a.hochgeladenAm?.seconds || 0));
        setUnterlagen(liste);
        setLaedt(false);
        setFehler("");
      },
      (e) => {
        setFehler(fehlerText(e));
        setLaedt(false);
      }
    );
    return stop;
  }, [baustelleId]);

  function oeffnen(d) {
    Linking.openURL(d.url).catch(() => {
      Alert.alert("Fehler", "Die Datei konnte nicht geöffnet werden.");
    });
  }

  if (laedt) return <Ladeanzeige text="Arbeitsauftrag wird geladen …" />;

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Fehlerkasten text={fehler} />
        {unterlagen.length === 0 ? (
          <Leerzustand
            symbol="📋"
            titel="Noch kein Arbeitsauftrag"
            text="Er erscheint hier, sobald das Angebot angenommen ist."
          />
        ) : (
          unterlagen.map((d) => (
            <Karte key={d.id} style={styles.zeile}>
              <View style={styles.kopf}>
                <Text style={styles.symbol}>📋</Text>
                <View style={{ flex: 1 }}>
                  {d.kategorie ? <Text style={styles.kategorie}>{d.kategorie}</Text> : null}
                  <Text style={styles.name} numberOfLines={1}>{d.name}</Text>
                  <Text style={styles.info}>{datumDe(d.hochgeladenAm)}</Text>
                </View>
              </View>
              <Knopf titel="Öffnen" variante="sekundaer" onPress={() => oeffnen(d)} style={styles.aktionsKnopf} />
            </Karte>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: farben.bg },
  scroll: { padding: 20, paddingBottom: 48 },
  zeile: { marginBottom: 12 },
  kopf: { flexDirection: "row", alignItems: "center", gap: 12 },
  symbol: { fontSize: 26 },
  name: { ...schrift.head, fontSize: groessen.h3, color: farben.text, letterSpacing: 0.5 },
  kategorie: {
    ...schrift.head, fontSize: 11, color: farben.rot, marginBottom: 2,
    textTransform: "uppercase", letterSpacing: 0.5,
  },
  info: { ...schrift.body, fontSize: 13, color: farben.textMatt, marginTop: 2 },
  aktionsKnopf: { marginTop: 14, paddingVertical: 12 },
});
