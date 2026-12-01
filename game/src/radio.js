// radio.js — Mbak Sari, the mainland radio operator. Each dawn she calls
// with the weather forecast and the countdown to the rescue boat KM
// Cahaya. The player hears the storm coming before it arrives, so the
// forecast is a mechanic, not decoration.

const DAWN_CALLS = {
  2: 'Pagi, Pak Darma. Langit cerah, laut tenang. Tinggal 6 malam lagi. Kapal KM Cahaya datang fajar hari ke-8.',
  3: 'Pak, malam ini BADAI. Hujan deras, sorot lampu memendek. Simpan minyakmu — dan jangan jauh-jauh dari mercusuar.',
  4: 'Badai lewat, Pak. Tinggal 4 malam lagi. KM Cahaya sudah berlayar dari Pelabuhan Merak.',
  5: 'Pagi yang tenang. Tinggal 3 malam lagi. Aku hitung lampumu dari darat — masih menyala, Pak.',
  6: 'Pak, BADAI LAGI malam ini. Hantu laut lebih cepat saat hujan. Perbaiki lampumu sebelum gelap.',
  7: 'Pak Darma... ini malam terakhir. Aku dengar Ratu Laut bangkit dari laut. Tahan lampumu. Fajar nanti KM Cahaya tiba.',
  8: 'KM Cahaya sudah di cakrawala, Pak. Tujuh malam — lampumu tak pernah padam. Pulanglah.',
};

// The dawn call for a day: the forecast line plus the countdown.
export function dawnCallFor(day) {
  return DAWN_CALLS[day] || 'Pagi, Pak Darma. Laut tenang. Bertahanlah sampai fajar.';
}

// Set the radio banner (also used for urgent mid-night warnings).
export function sayRadio(S, text, seconds) {
  S.radioText = text;
  S.radioT = seconds || 6;
}

export function updateRadio(S, dt) {
  if (S.radioT > 0) S.radioT -= dt;
}
