/* ======================================================================
   Móc Len Nhà Bông — dữ liệu dùng chung cho trình duyệt và build script.
   Chạy được như script thường trong HTML và require() được trong Node.
   ====================================================================== */

const SITE = {
  name: "Móc Len Nhà Bông",
  domain: "https://lennhabong.pages.dev",
  phone: "0912 345 678",
  zalo: "0912345678",
  zaloUrl: "https://zalo.me/0912345678",
  email: "hello@moclennhabong.vn",
  address: "TP. Hồ Chí Minh",
  hours: "8:00 – 20:00 hằng ngày",
};

const CATEGORIES = {
  hoa: {
    key: "hoa",
    slug: "hoa-moc-len",
    name: "Hoa móc len",
    title: "Hoa móc len móc tay, không phai màu",
    description:
      "Hoa móc tay từ len milk cotton mềm mịn: tulip, hướng dương, cúc và lan chuông. Một món quà không bao giờ tàn, phù hợp trang trí bàn làm việc hoặc tặng người thương.",
    intro:
      "Những bó hoa, chậu hoa móc từng mũi bằng len milk cotton — giữ được mãi, chẳng lo phai màu.",
    image: "assets/img/sunflower.jpg",
  },
  "thu-bong": {
    key: "thu-bong",
    slug: "thu-bong-moc-khoa",
    name: "Thú bông & móc khóa",
    title: "Thú bông và móc khóa móc len dễ thương",
    description:
      "Thỏ, mèo, vịt, gấu và móc khóa panda móc tay từ len mềm. Những người bạn nhỏ cho bàn học, giỏ xách hoặc làm quà tặng.",
    intro:
      "Những người bạn nhỏ móc tay, mỗi bé một tính cách — để bàn học hay làm quà tặng đều xinh.",
    image: "assets/img/bunny.jpg",
  },
  "nguyen-lieu": {
    key: "nguyen-lieu",
    slug: "nguyen-lieu-moc-len",
    name: "Nguyên liệu móc len",
    title: "Len, kim khâu và ghim đánh dấu cho người móc len",
    description:
      "Len milk cotton, len nhung, kim khâu len và ghim đánh dấu mũi — nguyên liệu tiệm đang dùng, chọn lọc cho người mới bắt đầu và người móc lâu năm.",
    intro:
      "Len và dụng cụ tiệm đang dùng hằng ngày, chọn sẵn cho bạn bắt đầu hoặc bổ sung tủ đồ nghề.",
    image: "assets/img/yarn-milk-cotton.jpg",
  },
};

const PRODUCTS = [
  {
    id: "tulip-set",
    slug: "chau-hoa-tulip-cuc-moc-len",
    name: "Chậu hoa tulip & cúc móc len",
    price: 185000,
    category: "hoa",
    image: "assets/img/tulip-set.jpg",
    badge: "Bán chạy",
    badgeTone: "rose",
    desc: "Hai chậu hoa móc tay: tulip hồng phấn và cúc trắng, chậu len điểm những trái tim nhỏ. Đặt trên bàn làm việc hay kệ sách đều xinh.",
    details: [
      "Chất liệu: len milk cotton",
      "Chậu cao khoảng 12 cm",
      "Gồm 2 chậu hoa",
      "Thời gian làm: 3–5 ngày",
    ],
  },
  {
    id: "tulip-mini",
    slug: "bo-3-chau-tulip-mini",
    name: "Bộ 3 chậu tulip mini",
    price: 165000,
    category: "hoa",
    image: "assets/img/tulip-mini.jpg",
    badge: "Mới",
    badgeTone: "",
    desc: "Ba chậu tulip nhỏ xíu màu hồng, trắng và tím — món quà nhỏ xinh cho bàn học, bệ cửa sổ hay góc làm việc.",
    details: [
      "Chậu cao khoảng 10 cm",
      "3 màu: hồng, trắng, tím",
      "Chất liệu: len milk cotton",
      "Có thể chọn lại màu khi đặt",
    ],
  },
  {
    id: "sunflower",
    slug: "bo-hoa-huong-duong-moc-len",
    name: "Bó hoa hướng dương móc len",
    price: 250000,
    category: "hoa",
    image: "assets/img/sunflower.jpg",
    badge: "Bán chạy",
    badgeTone: "rose",
    desc: "Bó 7 bông hướng dương móc tay rực rỡ cùng lá xanh mềm. Một món quà không bao giờ phai theo thời gian.",
    details: [
      "7 bông hoa kèm lá",
      "Cao khoảng 30 cm",
      "Chất liệu: len milk cotton",
      "Bó giấy kraft, sẵn sàng làm quà",
    ],
  },
  {
    id: "lily",
    slug: "chau-hoa-lan-chuong",
    name: "Chậu hoa lan chuông",
    price: 195000,
    category: "hoa",
    image: "assets/img/lily.jpg",
    badge: "Thủ công",
    badgeTone: "",
    desc: "Chậu lan chuông trắng muốt trong chậu len màu be, viền ren nhỏ — nhẹ nhàng như một góc vườn thu nhỏ.",
    details: [
      "Chậu cao khoảng 18 cm",
      "Chất liệu: len milk cotton",
      "Chậu len có viền ren",
      "Hàng làm theo đơn",
    ],
  },
  {
    id: "bunny",
    slug: "tho-moc-len",
    name: "Thỏ móc len (bộ 2 bé)",
    price: 220000,
    category: "thu-bong",
    image: "assets/img/bunny.jpg",
    badge: "Thủ công",
    badgeTone: "",
    desc: "Hai bé thỏ tai dài trong bộ yếm len pastel, mỗi bé một màu. Có thể đặt tên riêng hoặc thêu tên lên yếm.",
    details: [
      "Cao khoảng 22 cm",
      "Bộ gồm 2 bé",
      "Chất liệu: len milk cotton",
      "Nhận đặt màu và tên riêng",
    ],
  },
  {
    id: "keychain",
    slug: "moc-khoa-gau-panda",
    name: "Móc khóa gấu & panda",
    price: 45000,
    category: "thu-bong",
    image: "assets/img/keychain.jpg",
    badge: "Quà tặng",
    badgeTone: "",
    desc: "Móc khóa nhỏ gọn hình gấu nâu và panda, móc kim loại chắc chắn. Món quà nhỏ dễ thương cho bạn bè.",
    details: [
      "Cao khoảng 7 cm",
      "Móc kim loại chắc chắn",
      "Chất liệu: len milk cotton",
      "Chọn gấu nâu hoặc panda",
    ],
  },
  {
    id: "cat",
    slug: "meo-moc-len-deo-tui",
    name: "Mèo móc len đeo túi",
    price: 150000,
    category: "thu-bong",
    image: "assets/img/cat.jpg",
    badge: "",
    badgeTone: "",
    desc: "Chú mèo trắng với hai tai màu vàng và đen, đeo túi vải nhỏ xíu. Bé đứng được trên bàn và làm bạn đồng hành mỗi ngày.",
    details: [
      "Cao khoảng 15 cm",
      "Chất liệu: len milk cotton",
      "Có túi đeo chéo",
      "Màu tai: vàng và đen",
    ],
  },
  {
    id: "duck",
    slug: "vit-moc-len",
    name: "Vịt móc len",
    price: 90000,
    category: "thu-bong",
    image: "assets/img/duck.jpg",
    badge: "Mới",
    badgeTone: "",
    desc: "Vịt nằm úp và vịt đội mũ hướng dương — hai kiểu dễ thương, bạn có thể chọn một hoặc cả đôi.",
    details: [
      "Dài khoảng 12 cm",
      "2 kiểu: vịt nằm / vịt hướng dương",
      "Chất liệu: len nhung mềm",
      "Ghi chú kiểu muốn đặt khi đặt hàng",
    ],
  },
  {
    id: "yarn-milk-cotton",
    slug: "len-milk-cotton-50g",
    name: "Len Milk Cotton 50g",
    price: 18000,
    category: "nguyen-lieu",
    image: "assets/img/yarn-milk-cotton.jpg",
    badge: "",
    badgeTone: "",
    desc: "Sợi len mềm mịn, dai và ít xù, phù hợp móc hoa, thú bông và đồ chơi cho bé. Có nhiều màu để chọn.",
    details: [
      "Cuộn 50g",
      "Nhiều màu",
      "Sợi mềm, ít xù",
      "Phù hợp kim móc 2.5–3.5 mm",
    ],
  },
  {
    id: "yarn-velvet",
    slug: "len-nhung-dua",
    name: "Len nhung đũa",
    price: 35000,
    category: "nguyen-lieu",
    image: "assets/img/yarn-velvet.jpg",
    badge: "",
    badgeTone: "",
    desc: "Len nhung mềm mượt, lên mũi đều, thích hợp móc thú bông cỡ lớn, chăn và gối ôm.",
    details: [
      "Cuộn 100g",
      "Nhung mịn, đàn hồi tốt",
      "Nhiều màu pastel",
      "Phù hợp kim móc 4–5 mm",
    ],
  },
  {
    id: "needles",
    slug: "kim-khau-len",
    name: "Kim khâu len (bộ 6)",
    price: 25000,
    category: "nguyen-lieu",
    image: "assets/img/needles.jpg",
    badge: "",
    badgeTone: "",
    desc: "Bộ kim khâu len nhựa dẻo nhiều màu, đầu tròn an toàn, dùng để khâu ráp và giấu mối len.",
    details: [
      "Bộ gồm 6 kim",
      "Nhựa dẻo, đầu tròn",
      "Nhiều màu",
      "Kèm hộp đựng",
    ],
  },
  {
    id: "markers",
    slug: "ghim-danh-dau-mui",
    name: "Ghim đánh dấu mũi",
    price: 30000,
    category: "nguyen-lieu",
    image: "assets/img/markers.jpg",
    badge: "",
    badgeTone: "",
    desc: "Ghim nhựa nhiều màu, kẹp chắc vào mũi len, giúp đếm mũi dễ dàng khi móc vòng tròn.",
    details: [
      "Hộp 50 ghim",
      "Nhiều màu",
      "Kẹp chắc, không làm xước len",
      "Dùng cho móc và đan",
    ],
  },
];

const formatPrice = (value) => value.toLocaleString("vi-VN") + "₫";

if (typeof module !== "undefined" && module.exports) {
  module.exports = { SITE, CATEGORIES, PRODUCTS, formatPrice };
}
