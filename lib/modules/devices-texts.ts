import type { DevicesTexts } from "../types/texts";

const ms = (value: number): string => value.toLocaleString("tr-TR");

/** The Turkish defaults of every text the package can put in front of a user. */
const DEVICES_TEXTS: DevicesTexts = {
  findings: {
    match: "Okunan kod etiketteki değerle aynı. Okuyucu doğru ayarlı.",
    mismatch: (expected) =>
      `Okunan kod etiketteki değerden (${expected}) farklı. Doğru barkodu okuttuğunuzu denetleyin; sürerse okuyucuyu fabrika ayarına döndürün.`,
    layoutTurkishQ: (repaired) =>
      `Klavye düzeni uyuşmuyor: bilgisayar Türkçe Q klavyede, okuyucu İngilizce (ABD) klavye gibi yazıyor. Doğrusu “${repaired}”. Kalıcı çözüm: okuyucunun kılavuzundaki “Turkish Q” klavye ayar barkodunu okutun. O zamana kadar program bu durumu kendisi düzeltir.`,
    layoutUs: (repaired) =>
      `Klavye düzeni uyuşmuyor: okuyucu Türkçe Q klavyeye ayarlı, bilgisayar İngilizce klavyede. Doğrusu “${repaired}”. Okuyucunun kılavuzundan “USA” klavye ayar barkodunu okutun ya da bilgisayarda Türkçe Q klavyeye geçin.`,
    layoutOther:
      "Rakamlar doğru, harf ve işaretler yanlış: bilgisayar başka bir klavye düzeninde (ör. Türkçe F). Bilgisayarı Türkçe Q’ya alın ya da okuyucuyu bilgisayarın düzenine ayarlayın.",
    capsLock:
      "Büyük ve küçük harfler ters: Caps Lock açık. Caps Lock tuşuna basıp yeniden okutun.",
    extraPrefix: (extra) =>
      `Kodun başında fazladan “${extra}” var: okuyucu önek gönderiyor. Kılavuzdan önek (prefix, AIM ID) ayarını kapatın.`,
    extraSuffix: (extra) =>
      `Kodun sonunda fazladan “${extra}” var: okuyucu sonek gönderiyor. Kılavuzdan sonek ayarını yalnızca Enter (CR) yapın.`,
    missing: (count) =>
      `${String(count)} karakter eksik geldi: okuyucu bilgisayarın alabileceğinden hızlı yazıyor. Kılavuzdan karakter arası gecikmeyi (inter-character delay) artırın ya da başka bir USB kapısı deneyin.`,
    noSuffix:
      "Okuyucu koddan sonra Enter göndermiyor; program beklemeyle algıladı. Diğer programlarda da çalışması için kılavuzdan “Enter (CR) ekle” ayar barkodunu okutun.",
    tabSuffix:
      "Okuyucu koddan sonra Tab gönderiyor. Bu programda çalışır; arama kutularında Enter daha iyidir.",
    slow: (max) =>
      `Okuyucu yavaş yazıyor (karakter arası ${ms(max)} ms). Okutmalar ara sıra kaçarsa “Karakter arası en uzun süre”yi artırın.`,
    unknown: (characters) =>
      `Kodda beklenmedik karakterler var (${characters}). Okuyucunun klavye dili ayarını ve bilgisayarın klavye düzenini denetleyin.`,
  },
  test: {
    visible: (code) => `“${code}”`,
    speedValue: (average, max) =>
      `ortalama ${ms(average)} ms, en uzun ${ms(max)} ms`,
    durationValue: (duration, length) =>
      `${String(duration)} ms, ${String(length)} karakter`,
    suffixes: {
      enter: "Enter",
      tab: "Tab",
      none: "Yok (bekleme ile algılandı)",
    },
  },
  serial: {
    notSupported:
      "Bu ortam seri port cihazlarını desteklemiyor. Programın güncel sürümünü kullanın.",
    notAllowed:
      "Seri porta erişim izni verilmedi. Cihazı yeniden seçip izin verin.",
    openFailed:
      "Seri port açılamadı. Cihazın takılı olduğunu, başka bir programın portu kullanmadığını ve hız (baud) ayarını denetleyin.",
    readFailed:
      "Cihazdan gelen veri okunamadı. Kabloyu ve hız (baud) ayarını denetleyin.",
    writeFailed:
      "Cihaza veri gönderilemedi. Kabloyu denetleyip yeniden deneyin.",
    disconnected: "Cihazın bağlantısı kesildi. Kabloyu takıp yeniden bağlanın.",
  },
};

export default DEVICES_TEXTS;
