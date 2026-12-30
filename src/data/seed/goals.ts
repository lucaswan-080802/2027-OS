import type { CategoryId, Goal, GoalCategory, GoalMetric, MetricSource, MetricType } from '../../domain/types'

export const categories: GoalCategory[] = (
  [
    ['health', 'Health', 'Sức khỏe'],
    ['spirituality', 'Spirituality', 'Tâm linh'],
    ['environment', 'Environment', 'Môi trường sống'],
    ['career', 'Career', 'Sự nghiệp'],
    ['relationships', 'Relationships', 'Mối quan hệ'],
    ['habits', 'Habits', 'Thói quen'],
    ['finance', 'Finance', 'Tài chính'],
    ['travel', 'Travel', 'Du lịch'],
  ] as const
).map(([id, en, vi], order) => ({ id, order, name: { en, vi } }))

const activity: MetricSource = { kind: 'activity' }
type Spec = Partial<Omit<GoalMetric, 'id' | 'goalId' | 'type'>>
interface Seed { id: string; en: string; vi: string; type: MetricType; spec: Spec; optional?: boolean; originalTitle?: string }

function g(id: string, en: string, vi: string, type: MetricType, spec: Spec = {}, extra: Partial<Seed> = {}): Seed {
  return { id, en, vi, type, spec, ...extra }
}
const weekly = (target: number, annualTarget = target * 48, spec: Spec = {}): Spec => ({ target, annualTarget, ...spec })
const monthly = (target: number): Spec => ({ target, annualTarget: target * 12 })
const count = (annualTarget: number | null, spec: Spec = {}): Spec => ({ annualTarget, ...spec })
const places = (keys: string[], mode: 'any' | 'all' = 'any'): Spec => ({ source: { kind: 'destinations', keys, mode }, annualTarget: mode === 'all' ? keys.length : 1 })
const money = (measure: 'income' | 'expense' | 'savings' | 'debt', target: number | null, annualTarget: number | null = null): Spec => ({ source: { kind: 'finance', measure }, target, annualTarget })
const reflection: Spec = { annualTarget: 12 }

const seeds: Seed[] = [
  g('H01', 'Two sports sessions per week', 'Chơi thể thao 2 buổi mỗi tuần', 'weekly', weekly(2, 96)),
  g('H02', 'Two running sessions per week', 'Chạy bộ 2 buổi mỗi tuần', 'weekly', weekly(2, 96)),
  g('H03', 'Sleep before midnight', 'Ngủ trước 12 giờ đêm', 'daily', { target: 80, source: { kind: 'sleep' }, cutoff: '00:00' }),
  g('H04', 'Zinc and magnesium, only if my doctor approves', 'Bổ sung kẽm và magie (chỉ khi bác sĩ đồng ý)', 'daily'),
  g('H05', 'Attend prescribed eye appointments', 'Khám mắt đúng lịch hẹn', 'annual_count', { source: { kind: 'appointment', medical: 'eye' } }),
  g('H06', 'One balanced vegetarian meal per week', 'Một bữa chay cân bằng mỗi tuần', 'weekly', weekly(1)),
  g('H07', 'Take prescribed medication as instructed', 'Uống thuốc theo chỉ định của bác sĩ', 'daily'),
  g('H08', 'General health checkups per my care schedule', 'Khám sức khỏe tổng quát theo lịch', 'annual_count', { source: { kind: 'appointment', medical: 'checkup' } }),

  g('S01', 'Optional weekly lottery ticket', 'Mua vé số hằng tuần (không bắt buộc)', 'weekly', weekly(1), { optional: true }),
  g('S02', 'Charity or volunteering', 'Làm từ thiện, tình nguyện', 'annual_count', count(12)),
  g('S03', 'Visit a Buddhist temple on full-moon days', 'Đi chùa ngày rằm', 'annual_count', count(12)),
  g('S04', 'Meditate for ten minutes', 'Thiền 10 phút', 'weekly', weekly(5, 240, { countBy: 'day' })),
  g('S05', 'Write a journal', 'Viết nhật ký', 'weekly', weekly(5, 240, { countBy: 'day' })),
  g('S06', 'Read or copy Buddhist scriptures', 'Đọc hoặc chép kinh', 'annual_count', count(12)),
  g('S07', 'Practice yoga', 'Tập yoga', 'weekly', weekly(1)),
  g('S08', 'Astrology and Tarot for reflection', 'Chiêm tinh, Tarot để chiêm nghiệm', 'annual_count', count(12)),

  g('E01', 'Arrange weekly housekeeping', 'Thu xếp dọn nhà hằng tuần', 'weekly', weekly(1)),
  g('E02', 'Pickleball or Talent Management networking', 'Kết nối qua pickleball hoặc Talent Management', 'monthly', monthly(2)),
  g('E03', 'Healthy boundaries with negative people', 'Giữ ranh giới lành mạnh với người tiêu cực', 'monthly_reflection', reflection),
  g('E04', 'Keep a suitable home in Ho Chi Minh City', 'Duy trì chỗ ở phù hợp tại TP.HCM', 'monthly_reflection', reflection),
  g('E05', 'Participate in sports clubs', 'Tham gia câu lạc bộ thể thao', 'weekly', weekly(1)),
  g('E06', 'Keep indoor plants and greenery', 'Chăm cây xanh trong nhà', 'weekly', weekly(1)),
  g('E07', 'Practice yoga', 'Tập yoga', 'weekly', weekly(1)),
  g('E08', 'Build a joyful shared living environment', 'Ở với nhiều hồng hài nhi', 'monthly', monthly(2), { originalTitle: 'Ở với nhiều hồng hài nhi' }),

  g('C01', 'Keep two income-generating jobs', 'Duy trì hai công việc có thu nhập', 'monthly_reflection', reflection),
  g('C02', 'Salary increases in both jobs', 'Tăng lương ở cả hai công việc', 'checklist', { checklist: [{ id: 'job1', label: 'Job 1 / Công việc 1', done: false }, { id: 'job2', label: 'Job 2 / Công việc 2', done: false }] }),
  g('C03', 'Grow my network and keep a personal CRM', 'Mở rộng quan hệ, duy trì CRM cá nhân', 'annual_count', count(24)),
  g('C04', 'Late fewer than 12 times a year', 'Đi trễ dưới 12 lần mỗi năm', 'max_count', count(11)),
  g('C05', 'Optimize working time with AI', 'Tối ưu thời gian làm việc bằng AI', 'annual_count', count(12)),
  g('C06', 'Enroll in a second degree in English Language', 'Nhập học văn bằng 2 Ngôn ngữ Anh', 'milestone'),
  g('C07', 'Improve workplace communication', 'Cải thiện giao tiếp nơi công sở', 'monthly_reflection', reflection),
  g('C08', 'Attend more business trips', 'Đi công tác nhiều hơn', 'annual_count', count(4, { source: { kind: 'trips', purpose: 'business' } })),

  g('R01', 'Find compatible housemates or befriend mine', 'Tìm bạn cùng nhà hợp hoặc thân hơn với bạn cùng nhà', 'annual_count', count(12)),
  g('R02', 'More time with my adoptive grandmother', 'Dành thời gian cho bà nuôi', 'annual_count', count(12)),
  g('R03', 'Expand my professional network in Singapore', 'Mở rộng quan hệ nghề nghiệp tại Singapore', 'annual_count', count(10, { countBy: 'contact', locationFilter: 'singapore' })),
  g('R04', 'Go on twelve dates', 'Hẹn hò 12 lần', 'annual_count', count(12)),
  g('R05', 'Time with high-school and marketing friends', 'Gặp bạn cấp ba và bạn marketing', 'annual_count', count(12)),
  g('R06', 'Meaningful conversations with 20 interesting people', 'Trò chuyện sâu với 20 người thú vị', 'annual_count', count(20, { countBy: 'contact' })),
  g('R07', 'Keep positive relationships with colleagues', 'Giữ quan hệ tốt với đồng nghiệp', 'monthly', monthly(2)),
  g('R08', 'Healthier family relationships and boundaries', 'Quan hệ và ranh giới gia đình lành mạnh hơn', 'annual_count', count(12)),

  g('B01', 'Keep balanced eating habits', 'Ăn uống cân bằng', 'monthly_reflection', reflection),
  g('B02', 'Sleep early', 'Ngủ sớm', 'daily', { target: 80, source: { kind: 'sleep' }, cutoff: '00:00' }),
  g('B03', 'Attend all scheduled health appointments', 'Đi đủ các lịch hẹn sức khỏe', 'annual_count', { source: { kind: 'appointment', medical: 'any' }, target: 100 }),
  g('B04', 'Watch a movie every two weeks', 'Xem phim hai tuần một lần', 'annual_count', count(26)),
  g('B05', 'Manage spending responsibly', 'Quản lý chi tiêu có trách nhiệm', 'weekly', weekly(5, 240, { countBy: 'day' })),
  g('B06', 'Write a journal', 'Viết nhật ký', 'weekly', weekly(5, 240, { countBy: 'day' })),
  g('B07', 'Exercise regularly', 'Tập luyện đều đặn', 'weekly', weekly(3)),
  g('B08', 'Travel and explore the world', 'Du lịch khám phá thế giới', 'annual_count', count(6, { source: { kind: 'trips', purpose: 'any' } })),

  g('F01', 'Win the lottery (optional, outside my control)', 'Trúng số (ngoài tầm kiểm soát)', 'external', {}, { optional: true }),
  g('F02', 'Earn at least 20M VND per month', 'Thu nhập tối thiểu 20 triệu mỗi tháng', 'financial', money('income', 20_000_000, 12)),
  g('F03', 'Accumulate 100M VND in savings', 'Tích lũy 100 triệu tiết kiệm', 'financial', money('savings', 100_000_000)),
  g('F04', 'Buy or tailor a suit', 'Mua hoặc may một bộ vest', 'milestone'),
  g('F05', 'Pay off Visa credit card debt', 'Trả hết nợ thẻ Visa', 'financial', money('debt', null)),
  g('F06', 'Enjoy leisure money while still saving', 'Đủ tiền vui chơi mà vẫn tiết kiệm', 'monthly_reflection', reflection),
  g('F07', 'Buy the planned pair of shoes', 'Mua đôi giày đã dự định', 'milestone'),
  g('F08', 'Spend under 10M VND per month', 'Chi tiêu dưới 10 triệu mỗi tháng', 'financial', money('expense', 10_000_000, 12)),

  g('T01', 'Singapore', 'Singapore', 'milestone', places(['singapore'])),
  g('T02', 'Bangkok', 'Bangkok', 'milestone', places(['bangkok'])),
  g('T03', 'Tây Nguyên', 'Tây Nguyên', 'milestone', places(['baoloc', 'dalat', 'mangden'])),
  g('T04', 'Lý Sơn', 'Lý Sơn', 'milestone', places(['lyson'])),
  g('T05', 'Huế, Đà Nẵng, Cần Thơ, Măng Đen and Phú Yên', 'Huế, Đà Nẵng, Cần Thơ, Măng Đen, Phú Yên', 'checklist', places(['hue', 'danang', 'cantho', 'mangden', 'phuyen'], 'all')),
  g('T06', 'Hà Tiên', 'Hà Tiên', 'milestone', places(['hatien'])),
  g('T07', 'Nam Cát Tiên', 'Nam Cát Tiên', 'milestone', places(['namcattien'])),
  g('T08', 'Philippines', 'Philippines', 'milestone', places(['philippines'])),
]

const prefix: Record<string, CategoryId> = { H: 'health', S: 'spirituality', E: 'environment', C: 'career', R: 'relationships', B: 'habits', F: 'finance', T: 'travel' }

export const goals: Goal[] = seeds.map((s) => ({
  id: s.id,
  categoryId: prefix[s.id[0]!]!,
  order: Number(s.id.slice(1)),
  title: { en: s.en, vi: s.vi },
  originalTitle: s.originalTitle,
  notes: '',
  state: 'active',
  stateReason: '',
  optional: s.optional ?? false,
}))

export const metrics: GoalMetric[] = seeds.map((s) => ({
  id: s.id,
  goalId: s.id,
  type: s.type,
  source: activity,
  target: null,
  annualTarget: null,
  countBy: 'record',
  ...s.spec,
}))
