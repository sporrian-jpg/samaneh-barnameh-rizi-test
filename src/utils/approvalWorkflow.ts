import {
  ApprovalLevel,
  COMPANIES,
  CompanyCode,
  Position,
  RequestStatus,
  User
} from '../types';

export const PLANNING_HEAD_CODES = ['566412', '545036', '569679', '670158', '581800'];
export const HR_MANAGER_CODES = ['615695', '510846', '537730', '559487', '593074'];
export const DEPUTY_CODES = ['563254'];

export function getUserApprovalLevel(user: User): ApprovalLevel {
  if (user.approvalLevel) return user.approvalLevel;
  if (user.role === 'admin' || DEPUTY_CODES.includes(user.personnelCode)) {
    return 'deputy';
  }
  if (HR_MANAGER_CODES.includes(user.personnelCode)) {
    return 'hr_manager';
  }
  return 'planning_head';
}

export function getApprovalLevelLabel(level: ApprovalLevel): string {
  switch (level) {
    case 'planning_head':
      return 'رئیس برنامه‌ریزی شرکت';
    case 'hr_manager':
      return 'مدیر منابع انسانی شرکت';
    case 'deputy':
      return 'معاون طرح و برنامه‌ریزی نیروی انسانی';
  }
}

export function normalizeLegacyRequestStatus(status?: string): RequestStatus {
  switch (status) {
    case 'بدون درخواست':
      return 'بدون درخواست';
    case 'ثبت درخواست توسط شرکت':
    case 'در انتظار تایید رئیس برنامه‌ریزی':
      return 'در انتظار تایید رئیس برنامه‌ریزی';
    case 'تایید مدیریت تامین نیرو':
    case 'تایید رئیس برنامه‌ریزی':
      return 'تایید رئیس برنامه‌ریزی';
    case 'تایید مدیر منابع انسانی':
      return 'تایید مدیر منابع انسانی';
    case 'تایید معاونت توسعه سرمایه انسانی وزارت':
    case 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی':
      return 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی';
    case 'عدم تائید':
    case 'عدم تایید درخواست':
      return 'عدم تائید';
    case 'درخواست حذف از نیاز جذب':
      return 'درخواست حذف از نیاز جذب';
    case 'در حال اجرای فرایند جذب':
      return 'در حال اجرای فرایند جذب';
    case 'تکمیل جذب':
      return 'تکمیل جذب';
    default:
      return 'بدون درخواست';
  }
}

export interface ApprovalStageInfo {
  stageNumber: 1 | 2 | 3;
  level: ApprovalLevel;
  title: string;
  roleTitle: string;
  approverName?: string;
  approverCode?: string;
  status: 'completed' | 'current' | 'upcoming';
}

export function getApprovalStagesForPosition(
  company: CompanyCode,
  requestStatus: RequestStatus,
  users: User[]
): ApprovalStageInfo[] {
  const companyInfo = COMPANIES[company];
  const companyShort = company === 'HQ' ? 'ستاد وزارت نفت' : companyInfo.shortName;

  const planningHead = users.find(
    u => u.company === company && getUserApprovalLevel(u) === 'planning_head'
  );
  const hrManager = users.find(
    u => u.company === company && getUserApprovalLevel(u) === 'hr_manager'
  );
  const deputy = users.find(u => getUserApprovalLevel(u) === 'deputy');

  const isStage1Done =
    requestStatus === 'تایید رئیس برنامه‌ریزی' ||
    requestStatus === 'تایید مدیر منابع انسانی' ||
    requestStatus === 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی' ||
    requestStatus === 'در حال اجرای فرایند جذب' ||
    requestStatus === 'تکمیل جذب';

  const isStage2Done =
    requestStatus === 'تایید مدیر منابع انسانی' ||
    requestStatus === 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی' ||
    requestStatus === 'در حال اجرای فرایند جذب' ||
    requestStatus === 'تکمیل جذب';

  const isStage3Done =
    requestStatus === 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی' ||
    requestStatus === 'در حال اجرای فرایند جذب' ||
    requestStatus === 'تکمیل جذب';

  const stage1Status: ApprovalStageInfo['status'] = isStage1Done
    ? 'completed'
    : requestStatus === 'در انتظار تایید رئیس برنامه‌ریزی'
    ? 'current'
    : 'upcoming';

  const stage2Status: ApprovalStageInfo['status'] = isStage2Done
    ? 'completed'
    : requestStatus === 'تایید رئیس برنامه‌ریزی'
    ? 'current'
    : 'upcoming';

  const stage3Status: ApprovalStageInfo['status'] = isStage3Done
    ? 'completed'
    : requestStatus === 'تایید مدیر منابع انسانی'
    ? 'current'
    : 'upcoming';

  return [
    {
      stageNumber: 1,
      level: 'planning_head',
      title: '۱. مرحله اول',
      roleTitle: `رئیس برنامه‌ریزی ${companyShort}`,
      approverName: planningHead?.name,
      approverCode: planningHead?.personnelCode,
      status: stage1Status
    },
    {
      stageNumber: 2,
      level: 'hr_manager',
      title: '۲. مرحله دوم',
      roleTitle: `مدیر منابع انسانی ${companyShort}`,
      approverName: hrManager?.name,
      approverCode: hrManager?.personnelCode,
      status: stage2Status
    },
    {
      stageNumber: 3,
      level: 'deputy',
      title: '۳. مرحله سوم (نهایی)',
      roleTitle: 'معاون طرح و برنامه‌ریزی وزارت نفت',
      approverName: deputy?.name,
      approverCode: deputy?.personnelCode,
      status: stage3Status
    }
  ];
}

export interface ApprovalAction {
  nextStatus: RequestStatus;
  buttonLabel: string;
  shortLabel: string;
  tooltip: string;
  historyAction: string;
  historyNote: string;
  returnStatus?: RequestStatus;
  returnLabel?: string;
  isDisabled?: boolean;
}

export function isAllowedRecruitmentPlanForApproval(position: Position): boolean {
  const plans = position.recruitmentPlans && position.recruitmentPlans.length > 0 
    ? position.recruitmentPlans 
    : position.recruitmentPlan 
    ? [position.recruitmentPlan] 
    : [];

  if (plans.length === 0) return false;

  const allowedPlans = [
    'فراخوان آزمون استخدامی',
    'جذب نیروی قرارداد مدت معین',
    'جذب بند ج',
    'جذب از طریق بند ج',
    'جذب مشمولین بند (ج) ماده 87 برنامه ششم توسعه کشور-تنفیذ شده در برنامه هفتم پیشرفت کشور',
    'جذب نخبگان',
    'طرح نخبگان'
  ];

  return plans.some(plan => allowedPlans.some(ap => plan.includes(ap) || ap.includes(plan)));
}

export function getAvailableApprovalAction(
  position: Position,
  currentUser: User
): ApprovalAction | null {
  if (position.isOrgStructureBlocked || !isAllowedRecruitmentPlanForApproval(position)) return null;

  const userLevel = getUserApprovalLevel(currentUser);
  const sameCompany = currentUser.company === position.company;
  const companyName = COMPANIES[position.company]?.name || position.company;

  let baseAction: ApprovalAction | null = null;

  if (
    position.requestStatus === 'در انتظار تایید رئیس برنامه‌ریزی' &&
    userLevel === 'planning_head' &&
    sameCompany
  ) {
    baseAction = {
      nextStatus: 'تایید رئیس برنامه‌ریزی',
      buttonLabel: 'تایید مرحله اول (رئیس برنامه‌ریزی)',
      shortLabel: 'درخواست مرحله 1',
      tooltip: `تایید مرحله اول توسط رئیس برنامه‌ریزی ${companyName} و ارسال به مدیر منابع انسانی`,
      historyAction: 'تایید مرحله اول (رئیس برنامه‌ریزی شرکت)',
      historyNote: `تایید توسط ${currentUser.name} و ارجاع به مدیر منابع انسانی ${companyName}`
    };
  } else if (
    position.requestStatus === 'تایید رئیس برنامه‌ریزی' &&
    userLevel === 'hr_manager' &&
    sameCompany
  ) {
    baseAction = {
      nextStatus: 'تایید مدیر منابع انسانی',
      buttonLabel: 'تایید مرحله دوم (مدیر منابع انسانی)',
      shortLabel: 'درخواست مرحله 2',
      tooltip: `تایید مرحله دوم توسط مدیر منابع انسانی ${companyName} و ارسال به معاون طرح و برنامه‌ریزی وزارت نفت`,
      historyAction: 'تایید مرحله دوم (مدیر منابع انسانی شرکت)',
      historyNote: `تایید توسط ${currentUser.name} و ارجاع جهت تایید نهایی به معاون طرح و برنامه‌ریزی وزارت نفت`,
      returnStatus: 'در انتظار تایید رئیس برنامه‌ریزی',
      returnLabel: 'عودت به رئیس برنامه‌ریزی'
    };
  } else if (
    position.requestStatus === 'تایید مدیر منابع انسانی' &&
    userLevel === 'deputy'
  ) {
    baseAction = {
      nextStatus: 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی',
      buttonLabel: 'تایید نهایی (معاون طرح و برنامه‌ریزی وزارت نفت)',
      shortLabel: 'تائید نهایی',
      tooltip: 'تایید نهایی توسط معاون طرح و برنامه‌ریزی وزارت نفت',
      historyAction: 'تایید نهایی معاون طرح و برنامه‌ریزی وزارت نفت',
      historyNote: `تایید نهایی و صدور مجوز توسط ${currentUser.name}`,
      returnStatus: 'تایید رئیس برنامه‌ریزی',
      returnLabel: 'عودت به مدیر منابع انسانی'
    };
  } else if (
    position.requestStatus === 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی' &&
    userLevel === 'deputy'
  ) {
    baseAction = {
      nextStatus: 'در حال اجرای فرایند جذب',
      buttonLabel: 'شروع اجرای فرایند جذب',
      shortLabel: 'شروع جذب',
      tooltip: 'تغییر وضعیت به در حال اجرای فرایند جذب',
      historyAction: 'آغاز اجرای فرایند جذب',
      historyNote: `ابلاغ اجرا توسط ${currentUser.name}`
    };
  } else if (
    position.requestStatus === 'در حال اجرای فرایند جذب' &&
    userLevel === 'deputy'
  ) {
    baseAction = {
      nextStatus: 'تکمیل جذب',
      buttonLabel: 'تکمیل فرایند جذب',
      shortLabel: 'تکمیل جذب',
      tooltip: 'ثبت تکمیل جذب و پایان فرایند',
      historyAction: 'تکمیل فرایند جذب',
      historyNote: `تکمیل جذب ثبت شده توسط ${currentUser.name}`
    };
  } else if (
    position.requestStatus === 'درخواست حذف از نیاز جذب' &&
    userLevel === 'deputy'
  ) {
    baseAction = {
      nextStatus: 'بدون درخواست',
      buttonLabel: 'تائید حذف از نیاز جذب (خروج و بازگشت به مرحله اول)',
      shortLabel: 'درخواست حذف',
      tooltip: 'تائید درخواست حذف از نیاز جذب توسط معاون طرح و برنامه‌ریزی وزارت نفت، خروج سمت از نیاز جذب و بازگشت به مرحله اول',
      historyAction: 'تائید خروج از نیاز جذب و بازگشت به مرحله اول',
      historyNote: `درخواست حذف از نیاز جذب توسط ${currentUser.name} تائید شد؛ سمت از برنامه جذب خارج و به مرحله اول بازگردانده شد.`,
      returnStatus: position.preRemovalRequestStatus || 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی',
      returnLabel: 'عدم تائید حذف (ابقا در نیاز جذب)'
    };
  }

  return baseAction;
}

export function canUserApproveOrAdvance(
  position: Position,
  currentUser: User,
  targetStatus: RequestStatus
): boolean {
  const available = getAvailableApprovalAction(position, currentUser);
  if (!available) return false;
  return available.nextStatus === targetStatus || available.returnStatus === targetStatus;
}
