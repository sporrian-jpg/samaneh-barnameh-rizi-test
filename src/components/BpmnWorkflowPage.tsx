import React, { useState, useMemo, useRef } from 'react';
import { 
  GitFork, 
  Workflow, 
  Download, 
  Copy, 
  Check, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  RotateCcw, 
  Info, 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  Building2, 
  UserCheck, 
  ArrowLeft, 
  FileCode, 
  Eye, 
  AlertTriangle, 
  Layers, 
  ExternalLink,
  ChevronRight,
  Filter
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { RequestStatus, Position, COMPANIES } from '../types';
import { toPersianDigits, getRequestStatusBadgeClass, formatPositionGrade } from '../utils/formatters';

interface BpmnNode {
  id: string;
  type: 'start' | 'userTask' | 'serviceTask' | 'businessRuleTask' | 'gatewayXor' | 'gatewayAnd' | 'end' | 'terminateEnd' | 'dataObject';
  lane: 'subsidiary' | 'companyHr' | 'ministryHq' | 'recruitmentOps';
  title: string;
  description: string;
  statusMapping?: RequestStatus;
  sla?: string;
  actor: string;
  inputs?: string[];
  outputs?: string[];
  businessRules?: string[];
  x: number;
  y: number;
  width?: number;
  height?: number;
}

interface BpmnSequenceFlow {
  id: string;
  from: string;
  to: string;
  label?: string;
  condition?: string;
  isRejection?: boolean;
  path: string; // SVG path data
}

export const BpmnWorkflowPage: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { positions, setDetailModalPosition, setRequestModalPosition } = useApp();

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>('task_submit_req');
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [activeScenario, setActiveScenario] = useState<'ALL' | 'EXAM' | 'TRANSFER' | 'ELITE'>('ALL');
  const [isXmlModalOpen, setIsXmlModalOpen] = useState(false);
  const [copiedXml, setCopiedXml] = useState(false);

  // SVG Pan & Zoom state
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const dragStartRef = useRef({ x: 0, y: 0 });

  // Lanes Definition
  const lanes = [
    {
      id: 'subsidiary',
      title: 'مرحله ۱: ثبت درخواست و تایید رئیس برنامه‌ریزی شرکت',
      subtitle: 'شناسایی نیاز، تعیین شرایط تحصیلی پیشنهادی و تایید مرحله اول توسط رئیس برنامه‌ریزی شرکت',
      color: 'border-amber-400 bg-amber-500/10 text-amber-900',
      headerBg: 'bg-amber-600',
      y: 70,
      height: 180,
    },
    {
      id: 'companyHr',
      title: 'مرحله ۲: بررسی و تایید مدیر منابع انسانی همان شرکت',
      subtitle: 'کنترل چارت مصوب، عدم بلوکه بودن سازمانی و تایید مرحله دوم توسط مدیر منابع انسانی شرکت',
      color: 'border-blue-400 bg-blue-500/10 text-blue-900',
      headerBg: 'bg-blue-700',
      y: 250,
      height: 220,
    },
    {
      id: 'ministryHq',
      title: 'مرحله نهایی: تایید معاون طرح و برنامه‌ریزی نیروی انسانی',
      subtitle: 'بررسی موازنه صنعت نفت، تایید نهایی معاون طرح و برنامه‌ریزی و صدور مجوز جذب',
      color: 'border-emerald-400 bg-emerald-500/10 text-emerald-900',
      headerBg: 'bg-emerald-700',
      y: 470,
      height: 220,
    },
    {
      id: 'recruitmentOps',
      title: 'مرکز توسعه سرمایه انسانی، گزینش و امور کارکنان (مجری جذب)',
      subtitle: 'فراخوان آزمون / مصاحبه تخصصی / استعلام گزینش و طب صنعتی / انتصاب',
      color: 'border-purple-400 bg-purple-500/10 text-purple-900',
      headerBg: 'bg-purple-700',
      y: 690,
      height: 220,
    },
  ];

  // BPMN 2.0 Nodes Coordinates & Metadata
  const bpmnNodes: BpmnNode[] = useMemo(() => [
    // Lane 1: Subsidiary
    {
      id: 'start_vacant',
      type: 'start',
      lane: 'subsidiary',
      title: 'شناسایی نیازهای سازمانی با قابلیت جذب نیروی انسانی',
      description: 'شناسایی سمت فاقد شاغل یا نیاز به تامین به دلیل بازنشستگی، ارتقای/ جابجایی/ انتقال و... شاغل فعلی سمت',
      actor: 'رئیس واحد / مدیر متقاضی در شرکت فرعی',
      sla: 'شروع فرآیند',
      inputs: ['چارت تفصیلی سازمانی', 'وضعیت تصدی سمت'],
      outputs: ['شناسه سمت بلاتصدی'],
      x: 100,
      y: 130,
    },
    {
      id: 'task_prepare_req',
      type: 'userTask',
      lane: 'subsidiary',
      title: 'ثبت درخواست و انتظار تایید رئیس برنامه‌ریزی شرکت اصلی',
      description: 'پیشنهاد مقطع، تا ۳ رشته تحصیلی و شیوه جذب و ارسال به کارتابل رئیس برنامه‌ریزی شرکت',
      statusMapping: 'در انتظار تایید رئیس برنامه‌ریزی',
      actor: 'ثبت‌کننده درخواست در شرکت / ستاد',
      sla: '۲ روز کاری',
      inputs: ['استاندارد طبقه‌بندی مشاغل', 'سوابق شغل'],
      outputs: ['درخواست ثبت‌شده در صف تایید مرحله اول'],
      businessRules: ['رشته‌ها باید از لیست مصوب کدینگ وزارت نفت باشد', 'مقطع نباید کمتر از حداقل مصوب سمت باشد'],
      x: 230,
      y: 110,
      width: 150,
      height: 80,
    },
    {
      id: 'task_submit_req',
      type: 'userTask',
      lane: 'subsidiary',
      title: 'تایید مرحله اول: رئیس برنامه‌ریزی شرکت اصلی',
      description: 'بررسی نیازسنجی و تایید مرحله اول توسط رئیس برنامه‌ریزی همان شرکت جهت ارجاع به مدیر منابع انسانی',
      statusMapping: 'تایید رئیس برنامه‌ریزی',
      actor: 'رئیس برنامه‌ریزی در هر شرکت',
      sla: '۱ روز کاری',
      inputs: ['فرم تکمیل شده درخواست', 'دلایل توجیهی و فوریت'],
      outputs: ['تاییدیه مرحله اول (ارجاع به مدیر منابع انسانی شرکت)'],
      businessRules: ['کد پرسنلی رئیس برنامه‌ریزی شرکت احراز هویت می‌شود', 'انتخاب مقطع، رشته تحصیلی، شهر محل خدمت الزامی است.'],
      x: 440,
      y: 110,
      width: 150,
      height: 80,
    },
    {
      id: 'task_revise_subsidiary',
      type: 'userTask',
      lane: 'subsidiary',
      title: 'بازنگری و رفع نقص درخواست',
      description: 'اصلاح شرایط تحصیلی یا دلایل توجیهی در صورت عودت از مدیر منابع انسانی یا معاونت',
      actor: 'رئیس برنامه‌ریزی / متقاضی شرکت',
      sla: '۳ روز کاری',
      inputs: ['پیام و علل عودت'],
      outputs: ['درخواست ویرایش شده'],
      x: 650,
      y: 110,
      width: 140,
      height: 80,
    },

    // Lane 2: Company HR
    {
      id: 'task_check_structure',
      type: 'businessRuleTask',
      lane: 'companyHr',
      title: 'کنترل ساختار و عدم بلوکه بودن',
      description: 'بررسی سیستمی سمت در ساختار مصوب و اطمینان از عدم مسدود بودن سمت به دستور تشکیلات',
      actor: 'سامانه یکپارچه / کارشناس تشکیلات شرکت اصلی',
      sla: 'خودکار (چند دقیقه)',
      inputs: ['کد سمت سازمانی', 'وضعیت بلوکه تشکیلات'],
      outputs: ['گواهی استعلام ساختار'],
      businessRules: ['سمت‌های با وضعیت «بلوکه ساختار» به هیچ عنوان مجاز به ثبت درخواست نیستند'],
      x: 440,
      y: 290,
      width: 150,
      height: 80,
    },
    {
      id: 'gateway_blocked_check',
      type: 'gatewayXor',
      lane: 'companyHr',
      title: 'آیا سمت مجاز و غیربلوکه است؟',
      description: 'درگاه انحصاری تصمیم‌گیری وضعیت بلوکه سازمانی سمت',
      actor: 'موتور قوانین BPMN',
      x: 670,
      y: 305,
    },
    {
      id: 'task_hr_eval',
      type: 'userTask',
      lane: 'companyHr',
      title: 'تایید مرحله دوم: مدیر منابع انسانی شرکت',
      description: 'کنترل ظرفیت‌های سازمانی، جانمایی خانواده شغلی و تایید مرحله دوم توسط مدیر منابع انسانی همان شرکت',
      statusMapping: 'تایید مدیر منابع انسانی',
      actor: 'مدیر منابع انسانی در همان شرکت',
      sla: '۳ روز کاری',
      inputs: ['تاییدیه رئیس برنامه‌ریزی شرکت', 'گزارش ظرفیت سمت‌های بلاتصدی'],
      outputs: ['تاییدیه مرحله دوم مدیر منابع انسانی شرکت'],
      businessRules: ['تنها پس از تایید رئیس برنامه‌ریزی همان شرکت مجاز به تایید است'],
      x: 820,
      y: 290,
      width: 150,
      height: 80,
    },
    {
      id: 'gateway_hr_approval',
      type: 'gatewayXor',
      lane: 'companyHr',
      title: 'نتیجه ارزیابی مدیر منابع انسانی شرکت؟',
      description: 'تصمیم‌گیری پذیرش، عودت به رئیس برنامه‌ریزی یا رد قطعی در سطح شرکت',
      actor: 'مدیر منابع انسانی شرکت',
      x: 1030,
      y: 305,
    },
    {
      id: 'end_rejected_company',
      type: 'terminateEnd',
      lane: 'companyHr',
      title: 'رد قطعی درخواست (عدم تایید چارت)',
      description: 'رد درخواست و بایگانی به دلیل تغییرات ساختار سازمانی یا عدم تطابق',
      actor: 'سیستم کارتابل',
      x: 1035,
      y: 410,
    },

    // Lane 3: Ministry HQ
    {
      id: 'task_ministry_eval',
      type: 'userTask',
      lane: 'ministryHq',
      title: 'تایید نهایی: معاون طرح و برنامه‌ریزی نیروی انسانی',
      description: 'تطبیق نیاز با نقشه جامع نیروی انسانی صنعت نفت و تایید نهایی درخواست پس از تایید رئیس برنامه‌ریزی و مدیر منابع انسانی شرکت',
      statusMapping: 'تایید نهایی معاون طرح و برنامه‌ریزی نیروی انسانی',
      actor: 'معاون طرح و برنامه‌ریزی نیروی انسانی',
      sla: '۵ روز کاری',
      inputs: ['درخواست تایید شده رئیس برنامه‌ریزی و مدیر منابع انسانی شرکت', 'سهمیه‌های مصوب'],
      outputs: ['تاییدیه نهایی و مجوز رسمی جذب'],
      businessRules: ['تایید نهایی منوط به تکمیل مرحله ۱ و ۲ در شرکت متقاضی است'],
      x: 1000,
      y: 520,
      width: 160,
      height: 80,
    },
    {
      id: 'gateway_ministry_approval',
      type: 'gatewayXor',
      lane: 'ministryHq',
      title: 'تایید نهایی معاون طرح و برنامه‌ریزی؟',
      description: 'درگاه تصمیم‌گیری نهایی معاون طرح و برنامه‌ریزی نیروی انسانی',
      actor: 'معاون طرح و برنامه‌ریزی نیروی انسانی',
      x: 840,
      y: 535,
    },
    {
      id: 'task_issue_permit',
      type: 'serviceTask',
      lane: 'ministryHq',
      title: 'صدور مجوز رسمی و ابلاغ سهمیه',
      description: 'ثبت شماره مجوز در سامانه مرکزی و ارجاع الکترونیکی به مجریان آزمون یا انتقال',
      actor: 'سامانه متمرکز منابع انسانی وزارت نفت',
      sla: '۱ روز کاری',
      inputs: ['امضای دیجیتال معاونت'],
      outputs: ['سند رسمی مجوز جذب'],
      x: 640,
      y: 520,
      width: 150,
      height: 80,
    },

    // Lane 4: Recruitment Execution & Operations
    {
      id: 'task_execute_recruitment',
      type: 'userTask',
      lane: 'recruitmentOps',
      title: 'اجرای فرآیند جذب (آزمون / کاریابی)',
      description: 'برگزاری آزمون کتبی سراسری، مصاحبه‌های فنی-تخصصی، کانون ارزیابی و استعلام سوابق',
      statusMapping: 'در حال اجرای فرایند جذب',
      actor: 'مرکز توسعه سرمایه انسانی و مجری آزمون',
      sla: '۳۰ الی ۶۰ روز کاری',
      inputs: ['مجوز جذب وزارت', 'بانک سوالات و مراکز ارزیابی'],
      outputs: ['نفرات برگزیده نهایی'],
      x: 640,
      y: 740,
      width: 160,
      height: 80,
    },
    {
      id: 'task_medical_security',
      type: 'businessRuleTask',
      lane: 'recruitmentOps',
      title: 'بررسی همزمان گزینش و طب صنعتی',
      description: 'ارزیابی سلامت جسمانی متناسب با کار در مناطق عملیاتی/اقماری و صلاحیت عمومی گزینش',
      actor: 'هسته گزینش نفت و سازمان بهداشت و درمان صنعت نفت',
      sla: '۱۵ روز کاری',
      inputs: ['پرونده داوطلبان منتخب'],
      outputs: ['گواهی صلاحیت کار و تایید گزینش'],
      businessRules: ['صلاحیت پزشکی برای شرایط اقماری و نوبتکاری الزامی است'],
      x: 430,
      y: 740,
      width: 160,
      height: 80,
    },
    {
      id: 'task_onboard_appoint',
      type: 'serviceTask',
      lane: 'recruitmentOps',
      title: 'صدور حکم انتصاب و اشغال سمت',
      description: 'تخصیص شماره پرسنلی، صدور حکم کارگزینی و تغییر خودکار وضعیت سمت به «دارای شاغل»',
      statusMapping: 'تکمیل جذب',
      actor: 'سامانه کارگزینی و صدور احکام پرسنلی',
      sla: '۲ روز کاری',
      inputs: ['تاییدیه جامع گزینش و طب صنعتی'],
      outputs: ['حکم پرسنلی قطعی', 'سمت دارای شاغل'],
      businessRules: ['کد ملی شاغل به شماره سمت پیوند داده شده و وضعیت بلاتصدی خاتمه می‌یابد'],
      x: 230,
      y: 740,
      width: 150,
      height: 80,
    },
    {
      id: 'end_success',
      type: 'end',
      lane: 'recruitmentOps',
      title: 'تکمیل فرآیند تامین و جذب سمت',
      description: 'پایان موفق فرآیند و استقرار نیروی انسانی در پایگاه عملیاتی یا ستادی',
      actor: 'وزارت نفت جمهوری اسلامی ایران',
      x: 100,
      y: 760,
    },
  ], []);

  // Sequence Flows (BPMN connections with exact coordinates)
  const bpmnFlows: BpmnSequenceFlow[] = useMemo(() => [
    {
      id: 'flow_1',
      from: 'start_vacant',
      to: 'task_prepare_req',
      label: 'شروع',
      path: 'M 135 150 L 230 150',
    },
    {
      id: 'flow_2',
      from: 'task_prepare_req',
      to: 'task_submit_req',
      label: 'تکمیل فرم',
      path: 'M 380 150 L 440 150',
    },
    {
      id: 'flow_3',
      from: 'task_submit_req',
      to: 'task_check_structure',
      label: 'ارسال کارتابل',
      path: 'M 515 190 L 515 290',
    },
    {
      id: 'flow_4',
      from: 'task_check_structure',
      to: 'gateway_blocked_check',
      label: 'استعلام چارت',
      path: 'M 590 330 L 670 330',
    },
    {
      id: 'flow_5',
      from: 'gateway_blocked_check',
      to: 'task_hr_eval',
      label: 'چارت مجاز (غیربلوکه)',
      path: 'M 720 330 L 820 330',
    },
    {
      id: 'flow_blocked_reject',
      from: 'gateway_blocked_check',
      to: 'task_revise_subsidiary',
      label: 'بلوکه سازمانی / نقص',
      isRejection: true,
      path: 'M 695 305 L 695 190',
    },
    {
      id: 'flow_revise_resubmit',
      from: 'task_revise_subsidiary',
      to: 'task_submit_req',
      label: 'ارسال مجدد',
      path: 'M 650 150 L 590 150',
    },
    {
      id: 'flow_6',
      from: 'task_hr_eval',
      to: 'gateway_hr_approval',
      label: 'ارزیابی',
      path: 'M 970 330 L 1030 330',
    },
    {
      id: 'flow_hr_reject',
      from: 'gateway_hr_approval',
      to: 'end_rejected_company',
      label: 'رد قطعی',
      isRejection: true,
      path: 'M 1055 355 L 1055 410',
    },
    {
      id: 'flow_7',
      from: 'gateway_hr_approval',
      to: 'task_ministry_eval',
      label: 'تایید شرکت اصلی',
      path: 'M 1080 330 L 1120 330 L 1120 520',
    },
    {
      id: 'flow_8',
      from: 'task_ministry_eval',
      to: 'gateway_ministry_approval',
      label: 'بررسی سهمیه',
      path: 'M 1000 560 L 890 560',
    },
    {
      id: 'flow_ministry_return',
      from: 'gateway_ministry_approval',
      to: 'task_hr_eval',
      label: 'عودت جهت بازنگری سهمیه',
      isRejection: true,
      path: 'M 865 535 L 865 370',
    },
    {
      id: 'flow_9',
      from: 'gateway_ministry_approval',
      to: 'task_issue_permit',
      label: 'تایید وزارت نفت',
      path: 'M 840 560 L 790 560',
    },
    {
      id: 'flow_10',
      from: 'task_issue_permit',
      to: 'task_execute_recruitment',
      label: 'ابلاغ مجوز جذب',
      path: 'M 715 600 L 715 740',
    },
    {
      id: 'flow_11',
      from: 'task_execute_recruitment',
      to: 'task_medical_security',
      label: 'پذیرفته‌شدگان اولیه',
      path: 'M 640 780 L 590 780',
    },
    {
      id: 'flow_12',
      from: 'task_medical_security',
      to: 'task_onboard_appoint',
      label: 'صلاحیت کامل',
      path: 'M 430 780 L 380 780',
    },
    {
      id: 'flow_13',
      from: 'task_onboard_appoint',
      to: 'end_success',
      label: 'انتصاب و ثبت شاغل',
      path: 'M 230 780 L 135 780',
    },
  ], []);

  // Currently selected node object
  const selectedNode = useMemo(() => {
    return bpmnNodes.find(n => n.id === selectedNodeId) || bpmnNodes[1];
  }, [selectedNodeId, bpmnNodes]);

  // Positions currently matching the selected step's status
  const matchedPositions = useMemo(() => {
    if (!selectedNode?.statusMapping) return [];
    return positions.filter(p => p.requestStatus === selectedNode.statusMapping);
  }, [selectedNode, positions]);

  // Live Counts for each step
  const statusCounts = useMemo(() => {
    const map: Record<string, number> = {};
    positions.forEach(p => {
      map[p.requestStatus] = (map[p.requestStatus] || 0) + 1;
    });
    return map;
  }, [positions]);

  // Generate Standard BPMN 2.0 XML
  const bpmn2Xml = useMemo(() => {
    return `<?xml version="1.0" encoding="UTF-8"?>
<!-- BPMN 2.0 Specification for Iran Ministry of Petroleum Recruitment Approval Process -->
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL"
                  xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
                  xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
                  xmlns:di="http://www.omg.org/spec/DD/20100524/DI"
                  id="Definitions_RecruitmentWorkflow"
                  targetNamespace="http://mop.ir/schema/bpmn2/recruitment"
                  exporter="MOP Recruitment BPMN Engine"
                  exporterVersion="2.0">

  <bpmn:collaboration id="Collaboration_MOP_Recruitment">
    <bpmn:participant id="Participant_MOP" 
                      name="وزارت نفت جمهوری اسلامی ایران - فرآیند جامع تامین و جذب نیروی انسانی" 
                      processRef="Process_Recruitment_Workflow" />
  </bpmn:collaboration>

  <bpmn:process id="Process_Recruitment_Workflow" name="فرایند تایید درخواست‌های جذب و تصدی سمت" isExecutable="true">
    <bpmn:laneSet id="LaneSet_MOP">
      <bpmn:lane id="Lane_Subsidiary" name="مرحله اول: ثبت درخواست و تایید رئیس برنامه‌ریزی شرکت">
        <bpmn:flowNodeRef>start_vacant</bpmn:flowNodeRef>
        <bpmn:flowNodeRef>task_prepare_req</bpmn:flowNodeRef>
        <bpmn:flowNodeRef>task_submit_req</bpmn:flowNodeRef>
        <bpmn:flowNodeRef>task_revise_subsidiary</bpmn:flowNodeRef>
      </bpmn:lane>
      <bpmn:lane id="Lane_CompanyHR" name="مرحله دوم: بررسی و تایید مدیر منابع انسانی همان شرکت">
        <bpmn:flowNodeRef>task_check_structure</bpmn:flowNodeRef>
        <bpmn:flowNodeRef>gateway_blocked_check</bpmn:flowNodeRef>
        <bpmn:flowNodeRef>task_hr_eval</bpmn:flowNodeRef>
        <bpmn:flowNodeRef>gateway_hr_approval</bpmn:flowNodeRef>
        <bpmn:flowNodeRef>end_rejected_company</bpmn:flowNodeRef>
      </bpmn:lane>
      <bpmn:lane id="Lane_MinistryHQ" name="مرحله نهایی: تایید معاون طرح و برنامه‌ریزی نیروی انسانی">
        <bpmn:flowNodeRef>task_ministry_eval</bpmn:flowNodeRef>
        <bpmn:flowNodeRef>gateway_ministry_approval</bpmn:flowNodeRef>
        <bpmn:flowNodeRef>task_issue_permit</bpmn:flowNodeRef>
      </bpmn:lane>
      <bpmn:lane id="Lane_RecruitmentOps" name="مرکز توسعه سرمایه انسانی، گزینش و امور کارکنان (مجری جذب)">
        <bpmn:flowNodeRef>task_execute_recruitment</bpmn:flowNodeRef>
        <bpmn:flowNodeRef>task_medical_security</bpmn:flowNodeRef>
        <bpmn:flowNodeRef>task_onboard_appoint</bpmn:flowNodeRef>
        <bpmn:flowNodeRef>end_success</bpmn:flowNodeRef>
      </bpmn:lane>
    </bpmn:laneSet>

    <!-- Start Event -->
    <bpmn:startEvent id="start_vacant" name="شناسایی نیازهای سازمانی با قابلیت جذب نیروی انسانی" />

    <!-- Lane 1 Tasks -->
    <bpmn:userTask id="task_prepare_req" name="ثبت درخواست در انتظار تایید رئیس برنامه‌ریزی شرکت اصلی" />
    <bpmn:userTask id="task_submit_req" name="تایید مرحله اول: رئیس برنامه‌ریزی شرکت اصلی" />
    <bpmn:userTask id="task_revise_subsidiary" name="بازنگری و رفع نقص درخواست" />

    <!-- Lane 2 Tasks & Gateways -->
    <bpmn:businessRuleTask id="task_check_structure" name="کنترل ساختار سازمانی و عدم بلوکه بودن" />
    <bpmn:exclusiveGateway id="gateway_blocked_check" name="آیا سمت مجاز و غیربلوکه است؟" />
    <bpmn:userTask id="task_hr_eval" name="تایید مرحله دوم: مدیر منابع انسانی شرکت" />
    <bpmn:exclusiveGateway id="gateway_hr_approval" name="نتیجه ارزیابی مدیر منابع انسانی شرکت؟" />
    <bpmn:endEvent id="end_rejected_company" name="رد قطعی درخواست (عدم تایید چارت)" />

    <!-- Lane 3 Tasks & Gateways -->
    <bpmn:userTask id="task_ministry_eval" name="تایید نهایی: معاون طرح و برنامه‌ریزی نیروی انسانی" />
    <bpmn:exclusiveGateway id="gateway_ministry_approval" name="تایید نهایی معاون طرح و برنامه‌ریزی؟" />
    <bpmn:serviceTask id="task_issue_permit" name="صدور مجوز رسمی و ابلاغ سهمیه جذب" />

    <!-- Lane 4 Tasks & End -->
    <bpmn:userTask id="task_execute_recruitment" name="برگزاری آزمون سراسری / مصاحبه / کانون ارزیابی" />
    <bpmn:businessRuleTask id="task_medical_security" name="استعلام همزمان گزینش و طب صنعتی" />
    <bpmn:serviceTask id="task_onboard_appoint" name="صدور حکم انتصاب، کد پرسنلی و تغییر وضعیت سمت" />
    <bpmn:endEvent id="end_success" name="تکمیل موفق فرآیند و استقرار نیروی انسانی" />

    <!-- Sequence Flows -->
    <bpmn:sequenceFlow id="flow_1" sourceRef="start_vacant" targetRef="task_prepare_req" />
    <bpmn:sequenceFlow id="flow_2" sourceRef="task_prepare_req" targetRef="task_submit_req" />
    <bpmn:sequenceFlow id="flow_3" sourceRef="task_submit_req" targetRef="task_check_structure" />
    <bpmn:sequenceFlow id="flow_4" sourceRef="task_check_structure" targetRef="gateway_blocked_check" />
    <bpmn:sequenceFlow id="flow_5" name="مجاز" sourceRef="gateway_blocked_check" targetRef="task_hr_eval" />
    <bpmn:sequenceFlow id="flow_blocked_reject" name="بلوکه / نقص" sourceRef="gateway_blocked_check" targetRef="task_revise_subsidiary" />
    <bpmn:sequenceFlow id="flow_revise_resubmit" sourceRef="task_revise_subsidiary" targetRef="task_submit_req" />
    <bpmn:sequenceFlow id="flow_6" sourceRef="task_hr_eval" targetRef="gateway_hr_approval" />
    <bpmn:sequenceFlow id="flow_hr_reject" name="رد قطعی" sourceRef="gateway_hr_approval" targetRef="end_rejected_company" />
    <bpmn:sequenceFlow id="flow_7" name="تایید شرکت" sourceRef="gateway_hr_approval" targetRef="task_ministry_eval" />
    <bpmn:sequenceFlow id="flow_8" sourceRef="task_ministry_eval" targetRef="gateway_ministry_approval" />
    <bpmn:sequenceFlow id="flow_ministry_return" name="عودت به شرکت" sourceRef="gateway_ministry_approval" targetRef="task_hr_eval" />
    <bpmn:sequenceFlow id="flow_9" name="تایید وزارت" sourceRef="gateway_ministry_approval" targetRef="task_issue_permit" />
    <bpmn:sequenceFlow id="flow_10" sourceRef="task_issue_permit" targetRef="task_execute_recruitment" />
    <bpmn:sequenceFlow id="flow_11" sourceRef="task_execute_recruitment" targetRef="task_medical_security" />
    <bpmn:sequenceFlow id="flow_12" sourceRef="task_medical_security" targetRef="task_onboard_appoint" />
    <bpmn:sequenceFlow id="flow_13" sourceRef="task_onboard_appoint" targetRef="end_success" />
  </bpmn:process>
</bpmn:definitions>`;
  }, []);

  const handleDownloadXml = () => {
    const blob = new Blob([bpmn2Xml], { type: 'application/xml;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mop-recruitment-workflow-bpmn2.bpmn';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyXml = () => {
    navigator.clipboard.writeText(bpmn2Xml);
    setCopiedXml(true);
    setTimeout(() => setCopiedXml(false), 2000);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-150">
      {/* Main BPMN Workspace: Interactive Diagram + Inspector Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        
        {/* BPMN Diagram Viewport (3 Columns) */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          
          {/* Diagram Toolbar */}
          <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            {/* Legend & Guide pills */}
            <div className="flex items-center gap-3 text-[11px] text-slate-600 flex-wrap">
              <span className="font-bold text-slate-800 flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-slate-500" />
                <span>راهنمای نمادهای BPMN:</span>
              </span>
              <span className="inline-flex items-center gap-1 font-medium bg-white px-2 py-0.5 rounded border border-slate-200 shadow-2xs">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span>رویداد شروع/پایان</span>
              </span>
              <span className="inline-flex items-center gap-1 font-medium bg-white px-2 py-0.5 rounded border border-slate-200 shadow-2xs">
                <span className="w-3 h-2 rounded bg-sky-100 border border-sky-400" />
                <span>وظیفه کاربر (User Task)</span>
              </span>
              <span className="inline-flex items-center gap-1 font-medium bg-white px-2 py-0.5 rounded border border-slate-200 shadow-2xs">
                <span className="w-2.5 h-2.5 rotate-45 border-2 border-amber-600 bg-amber-50" />
                <span>درگاه تصمیم‌گیری (XOR Gateway)</span>
              </span>
              <span className="inline-flex items-center gap-1 font-medium bg-white px-2 py-0.5 rounded border border-slate-200 shadow-2xs">
                <span className="w-3 h-2 rounded bg-purple-100 border border-purple-400" />
                <span>سرویس خودکار (Service Task)</span>
              </span>
            </div>

            {/* Zoom, Fit & XML Export Controls */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => setIsXmlModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold rounded-md bg-slate-900 text-slate-100 border border-slate-700 hover:bg-slate-800 transition-colors cursor-pointer"
                title="مشاهده و دانلود کد استاندارد BPMN 2.0 XML"
              >
                <FileCode className="w-3.5 h-3.5 text-amber-400" />
                <span>خروجی استاندارد BPMN 2.0 XML</span>
              </button>
              <button
                onClick={() => setZoomLevel(prev => Math.min(prev + 0.15, 1.6))}
                className="p-1.5 rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
                title="بزرگنمایی"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => setZoomLevel(prev => Math.max(prev - 0.15, 0.65))}
                className="p-1.5 rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
                title="کوچک‌نمایی"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setZoomLevel(1);
                  setPan({ x: 0, y: 0 });
                }}
                className="p-1.5 rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
                title="بازنشانی اندازه نما"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <span className="font-vazir-fd font-bold text-slate-600 text-xs px-2">
                {toPersianDigits(Math.round(zoomLevel * 100))}%
              </span>
            </div>
          </div>

          {/* SVG Diagram Canvas */}
          <div 
            className="relative w-full h-[620px] sm:h-[680px] bg-slate-100/70 overflow-auto cursor-grab active:cursor-grabbing select-none"
            onMouseDown={(e) => {
              isDraggingRef.current = true;
              dragStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
            }}
            onMouseMove={(e) => {
              if (!isDraggingRef.current) return;
              setPan({
                x: e.clientX - dragStartRef.current.x,
                y: e.clientY - dragStartRef.current.y
              });
            }}
            onMouseUp={() => { isDraggingRef.current = false; }}
            onMouseLeave={() => { isDraggingRef.current = false; }}
          >
            <div 
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomLevel})`,
                transformOrigin: 'top right',
                transition: isDraggingRef.current ? 'none' : 'transform 0.1s ease-out'
              }}
              className="w-[1240px] h-[950px] p-6 relative"
            >
              <svg 
                viewBox="0 0 1200 930" 
                className="w-full h-full drop-shadow-sm"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  {/* Arrow markers */}
                  <marker
                    id="bpmn-arrow"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
                  </marker>

                  <marker
                    id="bpmn-arrow-reject"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#e11d48" />
                  </marker>

                  <marker
                    id="bpmn-arrow-active"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
                  </marker>
                </defs>

                {/* Pool Container Border */}
                <rect 
                  x="10" 
                  y="10" 
                  width="1180" 
                  height="900" 
                  rx="14" 
                  fill="#ffffff" 
                  stroke="#334155" 
                  strokeWidth="2.5" 
                />

                {/* Pool Header (Right Side in RTL) */}
                <rect 
                  x="1140" 
                  y="10" 
                  width="50" 
                  height="900" 
                  rx="12" 
                  fill="#0f172a" 
                />
                <text 
                  x="1165" 
                  y="460" 
                  fill="#f8fafc" 
                  fontSize="14" 
                  fontWeight="bold" 
                  textAnchor="middle" 
                  transform="rotate(90, 1165, 460)"
                  className="font-vazir-fd font-bold tracking-wider"
                >
                  فرآیند تامین و جذب نیروی انسانی وزارت نفت (BPMN 2.0)
                </text>

                {/* Swimlanes */}
                {lanes.map((lane) => (
                  <g key={lane.id}>
                    {/* Lane Background */}
                    <rect 
                      x="20" 
                      y={lane.y} 
                      width="1115" 
                      height={lane.height} 
                      fill={lane.id === 'subsidiary' ? '#fefce8' : lane.id === 'companyHr' ? '#eff6ff' : lane.id === 'ministryHq' ? '#ecfdf5' : '#faf5ff'} 
                      stroke="#cbd5e1" 
                      strokeWidth="1.5" 
                      strokeDasharray="4 2"
                    />

                    {/* Lane Header Banner on Right */}
                    <rect 
                      x="1000" 
                      y={lane.y} 
                      width="135" 
                      height={lane.height} 
                      fill={lane.id === 'subsidiary' ? '#fef08a' : lane.id === 'companyHr' ? '#dbeafe' : lane.id === 'ministryHq' ? '#d1fae5' : '#f3e8ff'} 
                      stroke="#94a3b8" 
                      strokeWidth="1"
                    />
                    
                    <foreignObject x="1005" y={lane.y + 15} width="125" height={lane.height - 30}>
                      <div className="h-full flex flex-col justify-center text-right p-1 font-vazir-fd">
                        <span className="text-[11px] font-bold text-slate-900 leading-snug">
                          {lane.title}
                        </span>
                        <span className="text-[9px] text-slate-600 mt-1 leading-tight line-clamp-3">
                          {lane.subtitle}
                        </span>
                      </div>
                    </foreignObject>
                  </g>
                ))}

                {/* Sequence Flows (Connecting lines) */}
                {bpmnFlows.map((flow) => {
                  const isReject = flow.isRejection;
                  return (
                    <g key={flow.id} className="transition-all">
                      <path 
                        d={flow.path} 
                        fill="none" 
                        stroke={isReject ? '#e11d48' : '#475569'} 
                        strokeWidth={isReject ? '2' : '2'} 
                        strokeDasharray={isReject ? '4 3' : 'none'}
                        markerEnd={`url(#${isReject ? 'bpmn-arrow-reject' : 'bpmn-arrow'})`}
                      />
                      {flow.label && (
                        <text 
                          x={flow.path.includes('L') ? (parseInt(flow.path.split(' ')[1]) + parseInt(flow.path.split('L')[1].trim().split(' ')[0])) / 2 : 500}
                          y={parseInt(flow.path.split(' ')[2]) - 8}
                          fill={isReject ? '#be123c' : '#334155'}
                          fontSize="10"
                          fontWeight="bold"
                          textAnchor="middle"
                          className="font-vazir-fd font-semibold select-none bg-white px-1"
                        >
                          {flow.label}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* BPMN Nodes (Tasks, Gateways, Events) */}
                {bpmnNodes.map((node) => {
                  const isSelected = selectedNodeId === node.id;
                  const countInStep = node.statusMapping ? (statusCounts[node.statusMapping] || 0) : 0;

                  // Render Start Event
                  if (node.type === 'start') {
                    return (
                      <g 
                        key={node.id} 
                        onClick={() => setSelectedNodeId(node.id)}
                        className="cursor-pointer group"
                      >
                        <circle 
                          cx={node.x + 18} 
                          cy={node.y + 18} 
                          r="18" 
                          fill="#ecfdf5" 
                          stroke="#10b981" 
                          strokeWidth={isSelected ? '3.5' : '2.5'}
                          className="transition-all group-hover:scale-105"
                        />
                        <circle cx={node.x + 18} cy={node.y + 18} r="6" fill="#10b981" />
                        <foreignObject x={Math.max(18, node.x - 62)} y={node.y + 40} width="160" height="40">
                          <div className="text-center text-[9.5px] font-bold text-emerald-900 leading-tight font-vazir-fd">
                            {node.title}
                          </div>
                        </foreignObject>
                      </g>
                    );
                  }

                  // Render End Events
                  if (node.type === 'end' || node.type === 'terminateEnd') {
                    const isTerminate = node.type === 'terminateEnd';
                    return (
                      <g 
                        key={node.id} 
                        onClick={() => setSelectedNodeId(node.id)}
                        className="cursor-pointer group"
                      >
                        <circle 
                          cx={node.x + 18} 
                          cy={node.y + 18} 
                          r="18" 
                          fill={isTerminate ? '#fff1f2' : '#f0fdf4'} 
                          stroke={isTerminate ? '#e11d48' : '#059669'} 
                          strokeWidth={isSelected ? '5' : '4'}
                          className="transition-all group-hover:scale-105"
                        />
                        {isTerminate ? (
                          <circle cx={node.x + 18} cy={node.y + 18} r="9" fill="#e11d48" />
                        ) : (
                          <circle cx={node.x + 18} cy={node.y + 18} r="13" fill="none" stroke="#059669" strokeWidth="2" />
                        )}
                        <text 
                          x={node.x + 18} 
                          y={node.y + 48} 
                          fill={isTerminate ? '#9f1239' : '#065f46'} 
                          fontSize="10" 
                          fontWeight="bold" 
                          textAnchor="middle" 
                          className="font-vazir-fd"
                        >
                          {node.title}
                        </text>
                      </g>
                    );
                  }

                  // Render Gateways (Diamond XOR)
                  if (node.type === 'gatewayXor' || node.type === 'gatewayAnd') {
                    const size = 50;
                    return (
                      <g 
                        key={node.id} 
                        onClick={() => setSelectedNodeId(node.id)}
                        className="cursor-pointer group"
                      >
                        <polygon 
                          points={`${node.x + size/2},${node.y} ${node.x + size},${node.y + size/2} ${node.x + size/2},${node.y + size} ${node.x},${node.y + size/2}`}
                          fill="#fffbeb" 
                          stroke="#d97706" 
                          strokeWidth={isSelected ? '3.5' : '2'}
                          className="transition-all group-hover:scale-105"
                        />
                        {/* XOR Cross symbol inside gateway */}
                        <path 
                          d={`M ${node.x + 18} ${node.y + 18} L ${node.x + 32} ${node.y + 32} M ${node.x + 32} ${node.y + 18} L ${node.x + 18} ${node.y + 32}`} 
                          stroke="#b45309" 
                          strokeWidth="3.5" 
                          strokeLinecap="round" 
                        />
                        <text 
                          x={node.x + size/2} 
                          y={node.y + size + 16} 
                          fill="#78350f" 
                          fontSize="10" 
                          fontWeight="bold" 
                          textAnchor="middle" 
                          className="font-vazir-fd max-w-[120px]"
                        >
                          {node.title}
                        </text>
                      </g>
                    );
                  }

                  // Render Standard Tasks (UserTask, ServiceTask, BusinessRuleTask)
                  const width = node.width || 150;
                  const height = node.height || 80;

                  return (
                    <g 
                      key={node.id} 
                      onClick={() => setSelectedNodeId(node.id)}
                      className="cursor-pointer group"
                    >
                      {/* Task Rect with rounded corners */}
                      <rect 
                        x={node.x} 
                        y={node.y} 
                        width={width} 
                        height={height} 
                        rx="10" 
                        fill={
                          isSelected 
                            ? '#fef3c7' 
                            : node.type === 'serviceTask' 
                            ? '#faf5ff' 
                            : node.type === 'businessRuleTask'
                            ? '#f0fdf4'
                            : '#ffffff'
                        } 
                        stroke={
                          isSelected 
                            ? '#d97706' 
                            : node.type === 'serviceTask' 
                            ? '#9333ea' 
                            : node.type === 'businessRuleTask'
                            ? '#16a34a'
                            : '#2563eb'
                        } 
                        strokeWidth={isSelected ? '2.5' : '1.5'}
                        className="transition-all group-hover:shadow-lg"
                      />

                      {/* BPMN Task Type Marker (Top Right Corner inside Task) */}
                      <g transform={`translate(${node.x + width - 24}, ${node.y + 6})`}>
                        {node.type === 'userTask' && (
                          // User icon marker 👤
                          <path 
                            d="M6 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM2 12c0-2 2-3 4-3s4 1 4 3v1H2v-1z" 
                            fill="#3b82f6" 
                          />
                        )}
                        {node.type === 'serviceTask' && (
                          // Service Cog marker ⚙️
                          <path 
                            d="M6 2l.8 1.4 1.6-.3.6 1.5-1.1 1.2.5 1.5 1.5.5-.3 1.6-1.5.6.3 1.6-1.6.8L6 11l-.8-1.4-1.6.3-.6-1.5 1.1-1.2-.5-1.5-1.5-.5.3-1.6 1.5-.6-.3-1.6 1.6-.8L6 2zm0 3.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z" 
                            fill="#9333ea" 
                          />
                        )}
                        {node.type === 'businessRuleTask' && (
                          // Business Rule / Table marker 📋
                          <rect x="2" y="2" width="12" height="11" rx="1.5" fill="none" stroke="#16a34a" strokeWidth="1.2" />
                        )}
                      </g>

                      {/* Live Position Counter Badge */}
                      {countInStep > 0 && (
                        <g transform={`translate(${node.x - 10}, ${node.y - 10})`}>
                          <circle cx="12" cy="12" r="12" fill="#059669" stroke="#ffffff" strokeWidth="2" />
                          <text 
                            x="12" 
                            y="16" 
                            fill="#ffffff" 
                            fontSize="10" 
                            fontWeight="bold" 
                            textAnchor="middle" 
                            className="font-vazir-fd font-bold"
                          >
                            {toPersianDigits(countInStep)}
                          </text>
                        </g>
                      )}

                      {/* Task Label HTML Text (Clean RTL wrap) */}
                      <foreignObject x={node.x + 8} y={node.y + 14} width={width - 24} height={height - 20}>
                        <div className="h-full flex flex-col justify-center text-right p-1 font-vazir-fd leading-tight">
                          <span className={`text-[11px] font-bold ${isSelected ? 'text-amber-950 font-black' : 'text-slate-900'}`}>
                            {node.title}
                          </span>
                          <span className="text-[9px] text-slate-500 mt-1 truncate">
                            {node.actor}
                          </span>
                        </div>
                      </foreignObject>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Footer Info on diagram controls */}
          <div className="p-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <div>
              <span>💡 برای جابجایی در نمودار کلیک کرده و بکشید (Pan) و با غلطک ماوس یا دکمه‌های بالا زوم کنید.</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700">کل سمت‌های فعال در چرخه جذب:</span>
              <span className="font-vazir-fd font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300">
                {toPersianDigits(positions.filter(p => p.requestStatus !== 'بدون درخواست').length)} درخواست
              </span>
            </div>
          </div>
        </div>

        {/* BPMN Inspector & Node Details Drawer (1 Column) */}
        <div className="lg:col-span-1 space-y-4">
          
          {/* Node Specification Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 text-right space-y-4">
            
            {/* Header with Type Badge */}
            <div className="pb-3 border-b border-slate-200">
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-mono">
                  {selectedNode.id}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  {selectedNode.type === 'userTask' ? 'وظیفه کاربر (User Task)' : 
                   selectedNode.type === 'serviceTask' ? 'سرویس خودکار (Service Task)' : 
                   selectedNode.type === 'businessRuleTask' ? 'قاعده کسب‌وکار (Business Rule)' : 
                   selectedNode.type === 'gatewayXor' ? 'گیت‌وی انحصاری (XOR)' : 'رویداد (Event)'}
                </span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 leading-snug">
                {selectedNode.title}
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {selectedNode.description}
              </p>
            </div>

            {/* Role & Actor */}
            <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 block">نقش و مسئول اقدام:</span>
              <span className="text-xs font-bold text-slate-800 block">
                {selectedNode.actor}
              </span>
              {selectedNode.sla && (
                <div className="flex items-center gap-1.5 text-[11px] text-amber-800 pt-1 border-t border-slate-200/60 font-medium">
                  <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>زمان استاندارد: <strong className="font-vazir-fd">۳۰ روز کاری</strong></span>
                </div>
              )}
            </div>

            {/* System Status Mapping */}
            {selectedNode.statusMapping && (
              <div className="bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-200 text-emerald-950 space-y-1.5">
                <span className="text-[10px] font-bold text-emerald-800 block">
                  وضعیت متناظر در سامانه جذب:
                </span>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-900">
                    {selectedNode.statusMapping}
                  </span>
                  <span className="font-vazir-fd font-bold text-xs bg-emerald-600 text-white px-2 py-0.5 rounded-full shadow-2xs">
                    {toPersianDigits(statusCounts[selectedNode.statusMapping] || 0)} سمت
                  </span>
                </div>
              </div>
            )}

            {/* Business Rules */}
            {selectedNode.businessRules && selectedNode.businessRules.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>قوانین کنترلی و شاخص‌های اعتبارسنجی:</span>
                </span>
                <ul className="space-y-1 text-[11px] text-slate-600 list-disc list-inside">
                  {selectedNode.businessRules.map((rule, idx) => (
                    <li key={idx} className="leading-snug">
                      {rule}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Inputs & Outputs */}
            {(selectedNode.inputs || selectedNode.outputs) && (
              <div className="grid grid-cols-2 gap-2 text-[10px] pt-2 border-t border-slate-100">
                {selectedNode.inputs && (
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block mb-0.5 font-bold">ورودی‌های فرآیند:</span>
                    {selectedNode.inputs.map((inp, idx) => (
                      <span key={idx} className="block text-slate-700 truncate">• {inp}</span>
                    ))}
                  </div>
                )}
                {selectedNode.outputs && (
                  <div className="bg-slate-50 p-2 rounded-lg border border-slate-200">
                    <span className="text-slate-400 block mb-0.5 font-bold">خروجی‌ها / اسناد:</span>
                    {selectedNode.outputs.map((out, idx) => (
                      <span key={idx} className="block text-slate-700 truncate">• {out}</span>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>

          {/* Live Positions Waiting In This Step */}
          {selectedNode.statusMapping && (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 text-right space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-600" />
                  <span>سمت‌های در انتظار این مرحله:</span>
                </h4>
                <span className="font-vazir-fd font-bold text-xs bg-slate-100 text-slate-800 px-2 py-0.5 rounded border border-slate-200">
                  {toPersianDigits(matchedPositions.length)}
                </span>
              </div>

              {matchedPositions.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">
                  در حال حاضر هیچ سمتی در این وضعیت قرار ندارد.
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                  {matchedPositions.slice(0, 10).map((pos) => {
                    const comp = COMPANIES[pos.company];
                    return (
                      <div 
                        key={pos.id}
                        className="p-2 rounded-lg border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/30 transition-all text-xs space-y-1 bg-slate-50/50"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 truncate max-w-[140px]" title={pos.title}>
                            {pos.title}
                          </span>
                          <span className="font-vazir-fd text-[10px] font-bold bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-700">
                            شماره {toPersianDigits(pos.positionNumber)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-500">
                          <span className={`font-semibold ${comp.color}`}>
                            {comp.shortName}
                          </span>
                          <span>پایه: <strong className="font-vazir-fd">{formatPositionGrade(pos.grade)}</strong></span>
                        </div>
                        <div className="pt-1 flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setDetailModalPosition(pos)}
                            className="text-[10px] text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-0.5"
                          >
                            <Eye className="w-3 h-3" />
                            <span>مشاهده شناسنامه</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {matchedPositions.length > 10 && (
                    <div className="text-center text-[10px] text-slate-400 pt-1">
                      و {toPersianDigits(matchedPositions.length - 10)} سمت دیگر...
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

        </div>

      </div>

      {/* BPMN 2.0 XML Export & Code Modal */}
      {isXmlModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-950 text-slate-100 rounded-2xl shadow-2xl max-w-4xl w-full border border-slate-800 overflow-hidden flex flex-col max-h-[90vh] text-right font-vazir-fd">
            
            {/* Modal Header */}
            <div className="p-4 sm:p-5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
                  <FileCode className="w-5 h-5 text-amber-400" />
                  <span>کد استاندارد OMG BPMN 2.0 XML (سازگار با نرم‌افزارهای فرآیندی)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  قابل بارگذاری و اجرا در ابزارهای Camunda Modeler, Signavio, bpmn.io و موتورهای فرآیند سازمانی
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyXml}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 transition-colors border border-slate-700"
                >
                  {copiedXml ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedXml ? 'کپی شد!' : 'کپی متن XML'}</span>
                </button>
                <button
                  onClick={handleDownloadXml}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>دانلود فایل (.bpmn)</span>
                </button>
                <button
                  onClick={() => setIsXmlModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* XML Preview Code Viewer */}
            <div className="p-4 overflow-y-auto flex-1 font-mono text-xs bg-slate-950 text-emerald-400/90 leading-relaxed dir-ltr text-left selection:bg-amber-400 selection:text-slate-950">
              <pre className="whitespace-pre overflow-x-auto">
                {bpmn2Xml}
              </pre>
            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-slate-900 border-t border-slate-800 text-xs text-slate-400 flex items-center justify-between">
              <span>استاندارد رسمی OMG BPMN 2.0 • وزارت نفت جمهوری اسلامی ایران</span>
              <button
                onClick={() => setIsXmlModalOpen(false)}
                className="px-4 py-1.5 rounded-lg text-xs font-bold text-slate-300 hover:bg-slate-800 transition-colors"
              >
                بستن پنجره
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
