/** Intake is always available. Replies depend on team availability. */
export const inquiryHours = {
  th: {
    title: "มีเรื่องเร่งด่วนแม้ในยามดึก?",
    message: "ฝากเรื่องได้ตลอด 24 ชั่วโมง ทีมงานจะติดต่อกลับเมื่อพร้อม",
    detail: "ฝากเรื่องได้ตลอด 24 ชั่วโมง หากเป็นเรื่องด่วน โปรดระบุในข้อความ ทีมงานจะติดต่อกลับเมื่อพร้อม",
  },
  en: {
    title: "Urgent inquiry after hours?",
    message: "Leave a message 24/7. Our team will reply when available.",
    detail: "Send a confidential inquiry 24/7. If it’s urgent, mention it in your message. We’ll reply when available.",
  },
  zh: {
    title: "深夜有急事？",
    message: "您可以全天 24 小时留言。团队会在能处理您的咨询时与您联系。",
    detail: "您可以全天 24 小时留言咨询，我们会为您保密。如有急事，请在留言中注明。团队会在能处理您的咨询时与您联系。",
  },
} as const;
