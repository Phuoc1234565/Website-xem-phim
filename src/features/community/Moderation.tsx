import { Flag } from "lucide-react";
import { CommunityFeed } from "./Discussion";
import styles from "./Discussion.module.css";

export function Moderation() {
  return (
    <section id="bao-cao-binh-luan" className={`wrap ${styles.section} ${styles.reports}`}
      aria-labelledby="tieu-de-bao-cao">
      <div className="section-head">
        <h2 id="tieu-de-bao-cao"><Flag size={22} aria-hidden />Báo cáo bình luận</h2>
      </div>
      <CommunityFeed />
    </section>
  );
}
