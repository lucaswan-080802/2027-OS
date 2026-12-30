import type { Lang } from '../domain/types'

/** Every interface label, as [English, Vietnamese]. Goal and template names live with their data. */
export const strings = {
  overview: ['Overview', 'Tổng quan'], mandala: ['Mandala', 'Mandala'], activities: ['My Activities', 'Hoạt động'], calendar: ['Calendar', 'Lịch'],
  projects: ['Projects', 'Dự án'], travel: ['Travel', 'Du lịch'], finance: ['Finance', 'Tài chính'], people: ['People', 'Mọi người'],
  reviews: ['Reviews', 'Đánh giá'], settings: ['Settings', 'Cài đặt'], more: ['More', 'Thêm'], log: ['Log', 'Ghi lại'], menu: ['Menu', 'Menu'],

  save: ['Save', 'Lưu'], cancel: ['Cancel', 'Hủy'], delete: ['Delete', 'Xóa'], edit: ['Edit', 'Sửa'], add: ['Add', 'Thêm'], close: ['Close', 'Đóng'],
  confirmDelete: ['Delete this? It cannot be undone.', 'Xóa mục này? Không thể hoàn tác.'], notes: ['Notes', 'Ghi chú'], date: ['Date', 'Ngày'], time: ['Time', 'Giờ'],
  title: ['Title', 'Tiêu đề'], name: ['Name', 'Tên'], status: ['Status', 'Trạng thái'], type: ['Type', 'Loại'], category: ['Category', 'Nhóm'],
  none: ['None', 'Không'], all: ['All', 'Tất cả'], today: ['Today', 'Hôm nay'], previous: ['Previous', 'Trước'], next: ['Next', 'Sau'], loading: ['Loading…', 'Đang tải…'],
  day: ['Day', 'Ngày'], week: ['Week', 'Tuần'], month: ['Month', 'Tháng'], year: ['Year', 'Năm'], optional: ['Optional', 'Không bắt buộc'],

  not_started: ['Not started', 'Chưa bắt đầu'], planned: ['Planned', 'Đã lên kế hoạch'], on_track: ['On track', 'Đúng tiến độ'], behind: ['Behind', 'Chậm tiến độ'],
  completed: ['Completed', 'Hoàn thành'], exempted: ['Exempted', 'Được miễn'],
  active: ['Active', 'Đang theo dõi'], paused: ['Paused', 'Tạm dừng'], exempt: ['Medically exempt', 'Miễn vì lý do y tế'], not_applicable: ['Not applicable', 'Không áp dụng'],

  logActivity: ['Log activity', 'Ghi hoạt động'], quickLog: ['Quick log', 'Ghi nhanh'], editRecord: ['Edit record', 'Sửa bản ghi'], recordGoal: ['Record for this goal', 'Ghi cho mục tiêu này'],
  duration: ['Duration (minutes)', 'Thời lượng (phút)'], completedSteps: ['What did you actually do?', 'Bạn đã thực sự làm gì?'], allDone: ['All done', 'Đã làm hết'],
  context: ['Context', 'Bối cảnh'], who: ['Who was there?', 'Có ai tham gia?'], newContact: ['New person’s name', 'Tên người mới'],
  affected: ['Goals this will update', 'Mục tiêu sẽ được cập nhật'], noAffected: ['No goals yet. Tick what you did or add a tag.', 'Chưa có mục tiêu nào. Hãy chọn việc đã làm hoặc gắn thẻ.'],
  personHint: ['Choose a person to count relationship goals.', 'Chọn người để tính mục tiêu về mối quan hệ.'],
  saveDone: ['Save as done', 'Lưu là đã làm'], savePlanned: ['Save as planned', 'Lưu kế hoạch'], saveAnyway: ['Save anyway', 'Vẫn lưu'],
  duplicate: ['An identical record already exists for this day.', 'Đã có bản ghi giống hệt trong ngày này.'],
  outsideYear: ['This date is outside the plan year, so it will be kept but not counted.', 'Ngày này nằm ngoài năm kế hoạch nên được lưu nhưng không tính.'],
  futureDone: ['A future date can only be saved as planned.', 'Ngày trong tương lai chỉ có thể lưu là kế hoạch.'],
  needStep: ['Tick at least one thing you did.', 'Hãy chọn ít nhất một việc đã làm.'],
  markDone: ['Mark done', 'Đánh dấu đã làm'], skipped: ['Skipped', 'Bỏ qua'], done: ['Done', 'Đã làm'], trip: ['Trip', 'Chuyến đi'], completeTrip: ['Also mark this trip completed', 'Đánh dấu chuyến đi đã hoàn thành'],
  sleepTime: ['Actual sleep time', 'Giờ ngủ thực tế'], distanceKm: ['Distance (km, optional)', 'Quãng đường (km, tùy chọn)'], finishTime: ['Time (optional)', 'Thành tích (tùy chọn)'], eventName: ['Event name (optional)', 'Tên sự kiện (tùy chọn)'],

  tag_networking: ['Networking', 'Kết nối'], tag_new_contact: ['New contact', 'Quen người mới'], tag_meaningful: ['Meaningful conversation', 'Trò chuyện ý nghĩa'],
  tag_professional: ['Professional', 'Công việc'], tag_colleagues: ['Colleagues', 'Đồng nghiệp'], tag_friends: ['Friends', 'Bạn bè'], tag_movie: ['Movie', 'Phim'],
  tag_date: ['Date', 'Hẹn hò'], tag_housemates: ['Housemates', 'Bạn cùng nhà'], tag_running: ['Running', 'Chạy bộ'], tag_business: ['Business', 'Công tác'],

  gridView: ['Grid', 'Lưới'], listView: ['List', 'Danh sách'], vision: ['My 2027 goal', 'Mục tiêu 2027 của tôi'], boardHint: ['Select a tile for details.', 'Chọn một ô để xem chi tiết.'],
  progress: ['Progress', 'Tiến độ'], annualTarget: ['Annual target', 'Mục tiêu năm'], periodTarget: ['Target', 'Mức cần đạt'], thisWeek: ['This week', 'Tuần này'], thisMonth: ['This month', 'Tháng này'],
  weeksMet: ['weeks met', 'tuần đạt'], monthsMet: ['months met', 'tháng đạt'], linkedActivities: ['Linked activities', 'Hoạt động liên quan'], history: ['History', 'Lịch sử'], noRecords: ['No records yet.', 'Chưa có bản ghi.'],
  goalSettings: ['Goal settings', 'Cài đặt mục tiêu'], titleEn: ['Title (English)', 'Tên (tiếng Anh)'], titleVi: ['Title (Vietnamese)', 'Tên (tiếng Việt)'], originalTitle: ['Original title', 'Tên gốc'],
  reason: ['Reason', 'Lý do'], reasonRequired: ['Add a reason for this status.', 'Hãy ghi lý do cho trạng thái này.'], cutoff: ['Asleep before', 'Ngủ trước'], locationFilter: ['Count contacts located in', 'Tính liên hệ ở'],
  checklist: ['Checklist', 'Danh sách việc'], places: ['Destinations', 'Điểm đến'], excludeOptional: ['Optional (not counted in success rate)', 'Không bắt buộc (không tính vào tỷ lệ)'],
  needTarget: ['Set the target from your care or medical plan.', 'Đặt mục tiêu theo lịch khám hoặc chỉ định của bác sĩ.'], needDebt: ['Enter your current card balance in Finance.', 'Nhập dư nợ thẻ hiện tại ở mục Tài chính.'],
  needApproval: ['Paused until your doctor approves supplements (Settings).', 'Tạm dừng cho đến khi bác sĩ đồng ý (Cài đặt).'], needSleep: ['Record your sleep time in Evening Shutdown.', 'Ghi giờ ngủ trong Kết thúc ngày.'],
  setTarget: ['set target', 'chưa đặt'], appointmentsHint: ['Updated from medical appointments in Calendar.', 'Cập nhật từ lịch khám trong mục Lịch.'],
  unit_months: ['months', 'tháng'], unit_contacts: ['people', 'người'], unit_places: ['places', 'nơi'],

  nextAction: ['Next up', 'Việc tiếp theo'], allClear: ['Nothing left for today.', 'Hôm nay đã xong.'], todayActivities: ['Today', 'Hôm nay'], weekRemaining: ['Left this week', 'Còn lại trong tuần'], weekClear: ['Weekly targets are met.', 'Đã đạt mục tiêu tuần.'],
  completedGoals: ['Completed Mandala goals', 'Mục tiêu Mandala đã hoàn thành'], consistency: ['Habit consistency', 'Độ đều đặn thói quen'], consistencyNote: ['Last 4 finished weeks', '4 tuần gần nhất đã qua'], consistencyEmpty: ['Appears after your first finished week.', 'Hiển thị sau tuần đầu tiên.'],
  byCategory: ['Eight life areas', 'Tám lĩnh vực'], upcoming: ['Upcoming', 'Sắp tới'], nothingUpcoming: ['No appointments or trips coming up.', 'Chưa có lịch hẹn hay chuyến đi.'], heatmap: ['Activity heatmap', 'Bản đồ thói quen'], records: ['records', 'bản ghi'],
  money: ['Money', 'Tiền bạc'], milestones: ['Milestones', 'Cột mốc'], overdue: ['Overdue', 'Quá hạn'], datesTbd: ['Dates TBD', 'Chưa chốt ngày'], planStarts: ['Your plan year starts on 1 January. Records before then are kept but not counted.', 'Năm kế hoạch bắt đầu ngày 1/1. Bản ghi trước đó được lưu nhưng không tính.'],
  chartWeekly: ['Weekly consistency', 'Độ đều đặn theo tuần'], chartCash: ['Monthly income and expenses', 'Thu chi hằng tháng'], chartSavings: ['Savings and debt', 'Tiết kiệm và nợ'], chartCategory: ['Goals completed by area', 'Mục tiêu hoàn thành theo lĩnh vực'], chartTravel: ['Travel completion', 'Tiến độ du lịch'],
  noChart: ['No records to chart yet.', 'Chưa có dữ liệu để vẽ.'], table: ['Show as table', 'Xem dạng bảng'], showCharts: ['Trends', 'Xu hướng'],

  schedules: ['Recurring schedules', 'Lịch lặp lại'], daily: ['Daily', 'Hằng ngày'], weekly: ['Weekly', 'Hằng tuần'], monthly: ['Monthly', 'Hằng tháng'], monthDays: ['Days of month', 'Ngày trong tháng'], enabled: ['On', 'Bật'],
  addEvent: ['Add event', 'Thêm sự kiện'], event: ['Event', 'Sự kiện'], repeatWeekly: ['Repeats every week', 'Lặp hằng tuần'], until: ['Until', 'Đến ngày'], medicalKind: ['Appointment type', 'Loại lịch khám'],
  ev_work: ['Work shift', 'Ca làm'], ev_teaching: ['Teaching', 'Lịch dạy'], ev_medical: ['Medical appointment', 'Lịch khám'], ev_temple: ['Full-moon temple visit', 'Đi chùa ngày rằm'], ev_education: ['Education milestone', 'Cột mốc học tập'], ev_birthday: ['Birthday', 'Sinh nhật'], ev_social: ['Social event', 'Sự kiện xã hội'], ev_other: ['Other', 'Khác'],
  med_eye: ['Eye', 'Mắt'], med_checkup: ['General checkup', 'Khám tổng quát'], med_other: ['Other', 'Khác'], scheduled: ['Scheduled', 'Đã hẹn'], attended: ['Attended', 'Đã đi'], missed: ['Missed', 'Bỏ lỡ'], cancelled: ['Cancelled', 'Đã hủy'],
  nothingHere: ['Nothing scheduled.', 'Chưa có lịch.'],

  addProject: ['Add project', 'Thêm dự án'], targetDate: ['Target date', 'Hạn'], linkedGoal: ['Completes goal', 'Hoàn thành mục tiêu'], addStep: ['Add a sub-task', 'Thêm việc nhỏ'], on_hold: ['On hold', 'Tạm hoãn'], projectDone: ['Done', 'Xong'],

  addTrip: ['Add trip', 'Thêm chuyến đi'], idea: ['Idea', 'Ý tưởng'], booked: ['Booked', 'Đã đặt'], proposed: ['Proposed', 'Đề xuất'], purpose: ['Purpose', 'Mục đích'],
  leisure: ['Leisure', 'Nghỉ ngơi'], running: ['Running', 'Chạy bộ'], culture: ['Cultural exploration', 'Khám phá văn hóa'], networking: ['Networking', 'Kết nối'], business: ['Business', 'Công tác'],
  plannedStart: ['Planned start', 'Dự kiến đi'], plannedEnd: ['Planned end', 'Dự kiến về'], actualStart: ['Actual start', 'Ngày đi thực tế'], actualEnd: ['Actual end', 'Ngày về thực tế'],
  estBudget: ['Estimated budget (VND)', 'Ngân sách dự kiến (VND)'], actBudget: ['Actual cost (VND)', 'Chi phí thực tế (VND)'], journal: ['Trip journal', 'Nhật ký chuyến đi'], otherPlace: ['Other place', 'Nơi khác'],
  timeline: ['2027 timeline', 'Dòng thời gian 2027'], destChecklist: ['Destinations', 'Điểm đến'], unscheduled: ['Open', 'Để trống'], needActualDate: ['Add the actual start date to complete this trip.', 'Nhập ngày đi thực tế để hoàn thành chuyến đi.'], needPlace: ['Choose at least one destination.', 'Chọn ít nhất một điểm đến.'],
  dateOrder: ['The end date is before the start date.', 'Ngày kết thúc trước ngày bắt đầu.'],

  income: ['Income', 'Thu nhập'], expense: ['Expense', 'Chi tiêu'], saving: ['To a fund', 'Chuyển vào quỹ'], withdrawal: ['From a fund', 'Rút từ quỹ'], repayment: ['Card repayment', 'Trả nợ thẻ'],
  amount: ['Amount (VND)', 'Số tiền (VND)'], source: ['Source', 'Nguồn'], fund: ['Fund', 'Quỹ'], onCard: ['Paid by Visa card (adds to debt)', 'Trả bằng thẻ Visa (tính vào nợ)'], addTx: ['Add transaction', 'Thêm giao dịch'], transactions: ['Transactions', 'Giao dịch'],
  actual: ['Actual', 'Thực tế'], target: ['Target', 'Mục tiêu'], forecast: ['Hypothetical forecast', 'Dự phóng giả định'], forecastNote: ['Year-end savings if every remaining month earned the income target and spent the full limit. Not a record.', 'Tiết kiệm cuối năm nếu các tháng còn lại đạt thu nhập mục tiêu và chi đúng hạn mức. Không phải số liệu thực.'],
  cashFlow: ['Cash flow', 'Dòng tiền'], incomeTarget: ['Monthly income target', 'Mục tiêu thu nhập tháng'], scenario: ['Second-half income scenario', 'Kịch bản thu nhập nửa cuối năm'], useScenario: ['Use in forecast from July', 'Dùng cho dự phóng từ tháng 7'], savingsTarget: ['Annual savings target', 'Mục tiêu tiết kiệm năm'], spendLimit: ['Monthly spending must stay below', 'Chi tiêu tháng phải dưới'],
  funds: ['Savings and funds', 'Tiết kiệm và quỹ'], balance: ['Balance', 'Số dư'], openingBalance: ['Starting balance', 'Số dư ban đầu'], countsSavings: ['Counts toward savings target', 'Tính vào mục tiêu tiết kiệm'], debt: ['Visa debt', 'Nợ Visa'], openingDebt: ['Balance owed before tracking', 'Dư nợ trước khi theo dõi'], notEntered: ['Not entered', 'Chưa nhập'], remaining: ['Remaining', 'Còn lại'], paid: ['Repaid', 'Đã trả'],
  purchases: ['Planned purchases', 'Dự định mua'], price: ['Budget', 'Ngân sách'], bought: ['Bought on', 'Ngày mua'], budgets: ['Budget categories', 'Hạn mức theo nhóm'], limit: ['Monthly limit', 'Hạn mức tháng'], addCategory: ['Add category', 'Thêm nhóm'], annualView: ['Annual progress', 'Tiến độ năm'], savedSoFar: ['Saved so far', 'Đã tiết kiệm'], amountRequired: ['Enter an amount above zero.', 'Nhập số tiền lớn hơn 0.'],

  addContact: ['Add person', 'Thêm người'], search: ['Search', 'Tìm kiếm'], field: ['Professional field', 'Lĩnh vực'], howMet: ['How we met', 'Quen nhau thế nào'], location: ['Location', 'Nơi ở'], lastSeen: ['Last interaction', 'Lần gặp gần nhất'], followUp: ['Next follow-up', 'Hẹn liên lạc lại'], addInteraction: ['Add interaction', 'Thêm tương tác'], meaningful: ['Meaningful conversation', 'Trò chuyện ý nghĩa'], uniqueMeaningful: ['unique meaningful connections', 'người đã trò chuyện sâu'], noPeople: ['No one here yet.', 'Chưa có ai.'],
  cc_family: ['Family', 'Gia đình'], cc_close_friends: ['Close friends', 'Bạn thân'], cc_highschool: ['High-school friends', 'Bạn cấp ba'], cc_marketing: ['Marketing network', 'Giới marketing'], cc_education: ['Education network', 'Giới giáo dục'], cc_talent: ['Talent management network', 'Giới Talent Management'], cc_sports: ['Sports community', 'Cộng đồng thể thao'], cc_colleagues: ['Colleagues', 'Đồng nghiệp'], cc_housemates: ['Housemates', 'Bạn cùng nhà'], cc_dating: ['Dating', 'Hẹn hò'],

  weeklyReview: ['Weekly review', 'Đánh giá tuần'], monthlyReview: ['Monthly review', 'Đánh giá tháng'], weekOf: ['Week of', 'Tuần bắt đầu'], routineCheck: ['Routines this week', 'Thói quen trong tuần'],
  q_well: ['What went well?', 'Điều gì diễn ra tốt?'], q_missed: ['Which routines did I miss?', 'Mình đã bỏ lỡ thói quen nào?'], q_simplify: ['What should I simplify?', 'Nên đơn giản hóa điều gì?'], q_priorities: ['My three priorities next week', 'Ba ưu tiên tuần tới'],
  q_happy: ['What made me happiest this month?', 'Điều gì khiến mình vui nhất tháng này?'], q_attention: ['Which area of life needs more attention?', 'Lĩnh vực nào cần quan tâm hơn?'], q_change: ['What is one meaningful change I can make next month?', 'Một thay đổi ý nghĩa cho tháng tới là gì?'],
  wheel: ['Wheel of Life', 'Bánh xe cuộc đời'], compareWith: ['Compare with', 'So sánh với'], scoreHint: ['Satisfaction, 1–10', 'Mức hài lòng, 1–10'], savedOk: ['Saved', 'Đã lưu'], pastReviews: ['Past reviews', 'Đánh giá đã lưu'], ceoCount: ['Personal CEO reviews this year', 'Số buổi CEO cá nhân trong năm'],

  language: ['Language', 'Ngôn ngữ'], theme: ['Theme', 'Giao diện'], light: ['Light', 'Sáng'], dark: ['Dark', 'Tối'], system: ['System', 'Theo máy'],
  supplements: ['My doctor has approved zinc and magnesium', 'Bác sĩ đã đồng ý cho tôi bổ sung kẽm, magie'],
  backup: ['Backup and export', 'Sao lưu và xuất dữ liệu'], exportJson: ['Download backup (JSON)', 'Tải bản sao lưu (JSON)'], importJson: ['Restore from backup', 'Khôi phục từ bản sao lưu'], lastBackup: ['Last backup', 'Sao lưu gần nhất'], never: ['Never', 'Chưa có'],
  csvHabits: ['Habits CSV', 'CSV thói quen'], csvActivities: ['Activities CSV', 'CSV hoạt động'], csvFinance: ['Finance CSV', 'CSV tài chính'],
  replaceConfirm: ['Replace ALL current records with this backup?', 'Thay thế TOÀN BỘ dữ liệu hiện tại bằng bản sao lưu này?'], restored: ['Backup restored.', 'Đã khôi phục.'], replace: ['Replace my records', 'Thay thế dữ liệu'],
  backupContains: ['Backup from', 'Bản sao lưu ngày'], reset: ['Erase everything and start over', 'Xóa tất cả và làm lại'], resetConfirm: ['Erase every record on this device? Download a backup first. This cannot be undone.', 'Xóa mọi dữ liệu trên máy này? Hãy sao lưu trước. Không thể hoàn tác.'],
  privacy: ['Your records stay in this browser. Nothing is sent anywhere. Backup files are not encrypted.', 'Dữ liệu chỉ nằm trong trình duyệt này, không gửi đi đâu. Tệp sao lưu không được mã hóa.'],
  welcome: ['Welcome to MANDALA', 'Chào mừng đến MANDALA'], welcomeNote: ['Optional starting numbers. Leave blank anything you do not know yet.', 'Vài số liệu ban đầu (tùy chọn). Để trống nếu chưa rõ.'], start: ['Start', 'Bắt đầu'],
} satisfies Record<string, [string, string]>

export type StringKey = keyof typeof strings
export const translate = (lang: Lang, key: StringKey) => strings[key][lang === 'vi' ? 1 : 0]
