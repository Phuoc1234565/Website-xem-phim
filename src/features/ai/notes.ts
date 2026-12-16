import "server-only";
import type { Milestone } from "./types";

// Reviewed directly against the burned-in Vietnamese subtitles. Keep each fact
// in the first episode that establishes it. Never use a synopsis as evidence.
export type Note = {
  id: string;
  text: string;
  matches: RegExp | "summary";
  subject?: "monster";
};
export type ReviewedRelease = Milestone & {
  slug: string;
  rev: number;
  local?: { id: string; sha256: string };
  notes: Note[];
};

export const releases: ReviewedRelease[] = [
  {
    slug: "after-zero", season: 1, episode: 1, rev: 1,
    local: {
      id: "after-zero-1",
      sha256: "742a2f24e840c84a92c46f0fd32374dbb8e5065ebbcd8589c22aabbfc051769c",
    },
    notes: [
      {
        id: "az-1-summary", matches: "summary",
        text: "Sau Ngày Số 0, Ren thức tỉnh khả năng nghe trước âm thanh và hướng dẫn người bên ngoài tìm cửa bảo trì.",
      },
      {
        id: "az-1-zero",
        matches: /^(?:ngay (?:so )?(?:0|khong|zero) la (?:gi|ngay gi|ngay nao)|chuyen gi (?:da )?xay ra (?:vao |trong )?ngay so (?:0|khong)|vi sao (?:goi|lai goi) la ngay so 0)$/,
        text: "Ngày Số 0 là tên người sống sót đặt cho ngày bầu trời nứt toác.",
      },
      {
        id: "az-1-creatures", subject: "monster",
        matches: /^(?:quai khe nut la gi|(?:nhung )?(?:con )?(?:quai vat|sinh vat|thu) (?:bo ra )?tu khe nut (?:duoc )?(?:goi la gi|ten (?:la )?gi)|(?:quai vat|sinh vat) (?:trong phim )?(?:duoc )?(?:goi la gi|ten (?:la )?gi)|thu gi bo ra tu khe nut)$/,
        text: "Những sinh vật bò ra từ khe nứt được gọi là Quái Khe Nứt.",
      },
      {
        id: "az-1-station",
        matches: /^(?:nhung )?nguoi (?:song sot|con song) (?:xuong |da )?(?:an nau|tru an|tru|lanh nan|tron) (?:o |tai )?dau$/,
        text: "Những người sống sót xuống ga tàu điện để trú ẩn.",
      },
      {
        id: "az-1-classes",
        matches: /^(?:di nang (?:co|chia (?:lam|thanh)) (?:may|bao nhieu|nhung) he(?: nao)?|(?:bon|4) he di nang la gi)$/,
        text: "Dị năng được chia thành bốn hệ gồm Cường hóa, Nguyên tố, Tinh thần và Quy tắc.",
      },
      {
        id: "az-1-ability",
        matches: /^(?:(?:di nang|nang luc|kha nang|suc manh) (?:cua )?ren(?: tsukishiro)? (?:la gi|la gi vay|thuoc he (?:gi|nao)|(?:thuoc |xep )?hang (?:gi|nao|may)|co tac dung gi)|ren(?: tsukishiro)? (?:da )?(?:(?:thuc tinh |co |so huu |nhan duoc )?(?:di nang|nang luc|kha nang|suc manh) (?:gi|nao|hang (?:may|gi|nao)|he (?:gi|nao))|(?:co the )?nghe (?:thay )?truoc (?:am thanh )?(?:bao nhieu|may|bao lau)(?: giay)?|(?:thuoc |la )?(?:he|hang) (?:gi|nao|may)|la ai))$/,
        text: "Ren Tsukishiro thức tỉnh dị năng hệ Quy tắc, hạng F, cho phép cậu nghe thấy âm thanh trước 10 giây.",
      },
      {
        id: "az-1-task",
        matches: /^(?:(?:nhiem vu|menh lenh) (?:tan thu|dau tien)(?: cua ren)? (?:la gi|yeu cau gi)|he thong (?:giao|ra lenh cho) ren (?:nhiem vu gi|lam gi))$/,
        text: "Nhiệm vụ tân thủ yêu cầu Ren đừng cứu người đang gõ cửa.",
      },
      {
        id: "az-1-route",
        matches: /^ren (?:da )?(?:chi (?:cho )?nguoi (?:go cua|ben ngoai) (?:di )?(?:loi nao|huong nao)|(?:giup|cuu) nguoi (?:go cua|ben ngoai) (?:nhu the nao|bang cach nao|the nao))$/,
        text: "Ren chỉ người bên ngoài tới cửa bảo trì bên trái, dặn đi chậm và sát tường.",
      },
    ],
  },
  {
    slug: "after-zero", season: 1, episode: 2, rev: 1,
    local: {
      id: "after-zero-2",
      sha256: "f5191b0e96bdfcd15bd3b890e093c35d6198aae5c2e2671d2c0509bbebc86eb7",
    },
    notes: [
      {
        id: "az-2-summary", matches: "summary",
        text: "Ren đưa Hina Kurose về phòng điều khiển cũ mà cậu dùng làm nơi trú ẩn. Cả hai nghe thấy tiếng gõ cửa.",
      },
      {
        id: "az-2-introduction",
        matches: /^(?:(?:co gai|nguoi) (?:ma )?ren (?:da )?(?:cuu|giup|gap) (?:la ai|ten (?:la )?gi)|hina(?: kurose)? la ai|co gai (?:ao vang )?(?:ten (?:la )?gi|la ai)|ten day du cua hina la gi|ren (?:da )?gap ai)$/,
        text: "Cô gái được Ren giúp đỡ tự giới thiệu mình là Hina Kurose.",
      },
      {
        id: "az-2-shelter",
        matches: /^(?:(?:noi|cho|khu) tru (?:an )?cua ren (?:la gi|la noi nao|o dau)|ren (?:da )?(?:dua|dan) (?:hina(?: kurose)?|co gai) (?:den |toi |ve |di )?dau|ren (?:da )?dung (?:noi nao|phong nao) lam (?:cho|noi) tru an)$/,
        text: "Ren đưa Hina đến phòng điều khiển cũ mà cậu đã biến thành nơi trú ẩn.",
      },
      {
        id: "az-2-reward",
        matches: /^(?:ren (?:da )?nhan (?:duoc )?(?:phan thuong )?gi(?: sau khi hoan thanh nhiem vu)?|phan thuong (?:cua ren |sau nhiem vu )?la gi|ren (?:da )?len cap (?:may|bao nhieu))$/,
        text: "Sau khi hoàn thành nhiệm vụ, Ren lên cấp 2 và nhận phần thưởng Echo Edge phẩm Hiếm.",
      },
      {
        id: "az-2-sound",
        matches: /^(?:(?:thuoc tinh )?tach am (?:la gi|co tac dung gi|lam gi)|vi sao tieng quat lang xuong)$/,
        text: "Thuộc tính Tách Âm làm tiếng ồn lắng xuống trong chốc lát.",
      },
    ],
  },
];
