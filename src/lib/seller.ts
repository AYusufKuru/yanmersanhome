export const seller = {
  name: "Yanmersanhome",
  email: "info@yanmersanhome.com",
  site: "https://yanmersanhome.com",
  /** Public contact details (İletişim page, contracts, footer). */
  address:
    "Çarşı Mah. Sürmene Sanayi Sitesi 4 Nolu Sk. No: 11, Sürmene / Trabzon",
  phone: "0546 217 92 48",
  phoneHref: "tel:+905462179248",
  instagram: "yanmersanhome",
};

/** Opens a WhatsApp chat with the store's number, with a short greeting. */
export const whatsappLink = `https://wa.me/${seller.phoneHref.replace(/\D/g, "")}?text=${encodeURIComponent(
  "Merhaba, yanmersanhome.com üzerinden yazıyorum.",
)}`;
