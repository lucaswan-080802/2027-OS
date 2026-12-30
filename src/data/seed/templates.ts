import type { ActivityGoalLink, ActivityTemplate, RecurringSchedule, SubAction } from '../../domain/types'

const sub = (id: string, en: string, vi: string): SubAction => ({ id, label: { en, vi } })
type T = Partial<ActivityTemplate> & Pick<ActivityTemplate, 'id' | 'icon' | 'defaultDuration'> & { en: string; vi: string }

const raw: T[] = [
  { id: 'morning', en: 'Morning Ritual', vi: 'Nghi thức buổi sáng', icon: 'sunrise', defaultDuration: 20, subActions: [sub('medication', 'Medication check', 'Uống thuốc theo chỉ định'), sub('supplement', 'Supplement check', 'Thực phẩm bổ sung'), sub('meditation', 'Meditation', 'Thiền'), sub('journal', 'Journaling', 'Viết nhật ký')] },
  { id: 'evening', en: 'Evening Shutdown', vi: 'Kết thúc ngày', icon: 'moon', defaultDuration: 15, fields: ['sleepTime'], subActions: [sub('sleep', 'Record actual sleep time', 'Ghi giờ ngủ thực tế'), sub('expenses', "Review today's expenses", 'Xem lại chi tiêu hôm nay'), sub('prepare', "Prepare tomorrow's appointments", 'Chuẩn bị lịch hẹn ngày mai'), sub('late', 'I was late today', 'Hôm nay tôi đi trễ')] },
  { id: 'sports', en: 'Social Sports', vi: 'Thể thao cộng đồng', icon: 'users', defaultDuration: 90, tags: ['networking', 'new_contact', 'meaningful'] },
  { id: 'running', en: 'Running', vi: 'Chạy bộ', icon: 'footprints', defaultDuration: 40, fields: ['eventName', 'distanceKm', 'finishTime'], tags: ['networking'] },
  { id: 'yoga', en: 'Yoga & Recovery', vi: 'Yoga & phục hồi', icon: 'flower', defaultDuration: 60 },
  { id: 'reset', en: 'Sunday Reset', vi: 'Chủ nhật sắp xếp', icon: 'home', defaultDuration: 90, subActions: [sub('housekeeping', 'Arrange housekeeping', 'Thu xếp dọn nhà'), sub('plants', 'Care for plants', 'Chăm cây'), sub('plan_meals', 'Plan balanced meals', 'Lên thực đơn cân bằng'), sub('plan_veg', 'Plan a vegetarian meal', 'Lên lịch bữa chay'), sub('veg_eaten', 'Ate a vegetarian meal this week', 'Đã ăn một bữa chay trong tuần'), sub('expenses', 'Review expenses', 'Xem lại chi tiêu'), sub('medical', 'Review medical appointments', 'Xem lại lịch khám')] },
  { id: 'coffee', en: 'Coffee Chat & Networking', vi: 'Cà phê & kết nối', icon: 'coffee', defaultDuration: 75, tags: ['professional', 'new_contact', 'meaningful', 'colleagues', 'friends', 'networking'] },
  { id: 'entertainment', en: 'Social Entertainment', vi: 'Giải trí cùng mọi người', icon: 'film', defaultDuration: 150, tags: ['movie', 'date', 'friends', 'housemates', 'colleagues'] },
  { id: 'spiritual', en: 'Spiritual & Giving Day', vi: 'Ngày tâm linh & cho đi', icon: 'heart', defaultDuration: 180, subActions: [sub('temple', 'Temple visit', 'Đi chùa'), sub('charity', 'Charity or volunteering', 'Từ thiện, tình nguyện'), sub('scripture', 'Scripture reading or copying', 'Đọc hoặc chép kinh'), sub('tarot', 'Tarot or astrology reflection', 'Chiêm nghiệm Tarot, chiêm tinh')] },
  { id: 'family', en: 'Family & Relationship Day', vi: 'Ngày gia đình & quan hệ', icon: 'family', defaultDuration: 180, subActions: [sub('grandmother', 'Time with my adoptive grandmother', 'Dành thời gian cho bà nuôi'), sub('family', 'Family connection or a healthy boundary', 'Kết nối gia đình, giữ ranh giới'), sub('new_housemate', 'Met or bonded with a housemate', 'Gặp hoặc thân hơn với bạn cùng nhà'), sub('shared_home', 'Something joyful at home', 'Một điều vui ở nhà chung')] },
  { id: 'ceo', en: 'Personal CEO Day', vi: 'Ngày CEO cá nhân', icon: 'briefcase', defaultDuration: 120, subActions: [sub('career', 'Career review', 'Rà soát sự nghiệp'), sub('salary', 'Salary review', 'Rà soát lương'), sub('ai', 'Optimized an AI workflow', 'Đã tối ưu một quy trình bằng AI'), sub('crm', 'CRM review', 'Rà soát CRM'), sub('cashflow', 'Income and expenses review', 'Rà soát thu chi'), sub('savings', 'Savings and debt review', 'Rà soát tiết kiệm và nợ'), sub('education', 'Education progress review', 'Rà soát việc học')] },
  { id: 'adventure', en: 'Adventure & Field Trip', vi: 'Khám phá & đi thực tế', icon: 'map', defaultDuration: 480, fields: ['eventName'], tags: ['running', 'networking', 'business'] },
]

export const templates: ActivityTemplate[] = raw.map(({ en, vi, ...t }, order) => ({ order, name: { en, vi }, subActions: [], tags: [], fields: [], ...t }))

function link(templateId: string, goalIds: string[], cond: Partial<Pick<ActivityGoalLink, 'subActionId' | 'tagsAny' | 'requiresContact'>> = {}): ActivityGoalLink[] {
  return goalIds.map((goalId) => ({
    id: [templateId, goalId, cond.subActionId ?? '', (cond.tagsAny ?? []).join('+')].join(':'),
    templateId, goalId, subActionId: null, tagsAny: [], requiresContact: false, ...cond,
  }))
}

export const links: ActivityGoalLink[] = [
  ...link('morning', ['H07'], { subActionId: 'medication' }),
  ...link('morning', ['H04'], { subActionId: 'supplement' }),
  ...link('morning', ['S04'], { subActionId: 'meditation' }),
  ...link('morning', ['S05', 'B06'], { subActionId: 'journal' }),
  ...link('evening', ['H03', 'B02'], { subActionId: 'sleep' }),
  ...link('evening', ['B05'], { subActionId: 'expenses' }),
  // Preparing appointments proves nothing about punctuality; only an actual lateness counts.
  ...link('evening', ['C04'], { subActionId: 'late' }),
  ...link('sports', ['H01', 'B07', 'E05']),
  ...link('sports', ['E02'], { tagsAny: ['networking'] }),
  ...link('sports', ['C03'], { tagsAny: ['new_contact', 'networking'], requiresContact: true }),
  ...link('sports', ['R06'], { tagsAny: ['meaningful'], requiresContact: true }),
  ...link('running', ['H02', 'B07']),
  ...link('running', ['C03'], { tagsAny: ['networking'], requiresContact: true }),
  ...link('yoga', ['S07', 'E07', 'B07']),
  ...link('reset', ['E01'], { subActionId: 'housekeeping' }),
  ...link('reset', ['E06'], { subActionId: 'plants' }),
  ...link('reset', ['H06'], { subActionId: 'veg_eaten' }),
  ...link('reset', ['B05'], { subActionId: 'expenses' }),
  ...link('coffee', ['C03'], { tagsAny: ['professional', 'new_contact', 'networking'], requiresContact: true }),
  ...link('coffee', ['R03'], { requiresContact: true }),
  ...link('coffee', ['R06'], { tagsAny: ['meaningful'], requiresContact: true }),
  ...link('coffee', ['R07'], { tagsAny: ['colleagues'] }),
  ...link('coffee', ['E02'], { tagsAny: ['networking'] }),
  ...link('coffee', ['R05'], { tagsAny: ['friends'] }),
  ...link('entertainment', ['B04'], { tagsAny: ['movie'] }),
  ...link('entertainment', ['R04'], { tagsAny: ['date'] }),
  ...link('entertainment', ['R05'], { tagsAny: ['friends'] }),
  ...link('entertainment', ['E08'], { tagsAny: ['housemates'] }),
  ...link('entertainment', ['R07'], { tagsAny: ['colleagues'] }),
  ...link('spiritual', ['S03'], { subActionId: 'temple' }),
  ...link('spiritual', ['S02'], { subActionId: 'charity' }),
  ...link('spiritual', ['S06'], { subActionId: 'scripture' }),
  ...link('spiritual', ['S08'], { subActionId: 'tarot' }),
  ...link('family', ['R02'], { subActionId: 'grandmother' }),
  ...link('family', ['R08'], { subActionId: 'family' }),
  ...link('family', ['R01'], { subActionId: 'new_housemate' }),
  ...link('family', ['E08'], { subActionId: 'shared_home' }),
  ...link('ceo', ['C05'], { subActionId: 'ai' }),
  ...link('adventure', ['B08']),
  ...link('adventure', ['H02', 'B07'], { tagsAny: ['running'] }),
  ...link('adventure', ['C03'], { tagsAny: ['networking'], requiresContact: true }),
]

const plan = (id: string, freq: RecurringSchedule['freq'], days: number[] = []): RecurringSchedule => ({
  id, templateId: id, freq,
  weekdays: freq === 'weekly' ? days : [],
  monthDays: freq === 'monthly' ? days : [],
  startDate: '2027-01-01', endDate: '2027-12-31', active: true,
})

export const schedules: RecurringSchedule[] = [
  plan('morning', 'daily'), plan('evening', 'daily'),
  plan('sports', 'weekly', [2, 6]), plan('running', 'weekly', [1, 4]), plan('yoga', 'weekly', [3]), plan('reset', 'weekly', [7]),
  plan('coffee', 'monthly', [9, 23]), plan('entertainment', 'monthly', [13, 27]), plan('spiritual', 'monthly', [15]), plan('family', 'monthly', [6, 20]), plan('ceo', 'monthly', [28]),
]
