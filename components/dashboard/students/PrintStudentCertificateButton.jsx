"use client";

import { useState } from "react";
import { Award, Printer } from "lucide-react";
import QRCode from "qrcode";

import { Button } from "@/components/ui/button";
import { getMadrasaProfile } from "@/lib/api/settings";
import {
  createAndIssueCustomCertificate,
  getOrCreateIssuedStudentCertificate,
} from "@/lib/api/certificates";
import { getMediaUrl } from "@/lib/apiClient";
import { getPrintThemeCss } from "@/lib/printTheme";
import { getApiErrorMessage, toast } from "@/lib/toast";

export const certificateConfigs = {
  male: {
    label: "طلبہ (بنین)",
    genderTag: "برائے طالب علم",
    guardianRel: "ولد",
    studentLabel: "طالب علم",
    titles: {
      nazera: "شَهَادَةُ خَتْمِ القُرْآنِ الكَرِيمِ (بنین ناظرہ)",
      hifz: "شَهَادَةُ حِفْظِ القُرْآنِ الكَرِيمِ (بنین حفظ)",
      tarjama: "شَهَادَةُ تَرْجَمَةِ القُرْآنِ الكَرِيمِ (بنین ترجمہ)",
      alimiyyah_first: "شَهَادَةُ العَالِمِيَّةِ الاولى (عالمیہ اول بنین)",
      alimiyyah: "شَهَادَةُ العَالِمِيَّة (عالمیہ بنین)",
      tajweed: "شَهَادَةُ التجويد والقراءة (بنین تجوید)",
    },
    descriptions: {
      nazera: "شعبہ ناظرۂ قرآنِ کریم کی تکمیل اور تلاوت و ختمِ کلامِ پاک کی مستند عربی سند برائے طلبہ",
      hifz: "شعبہ تحفیظِ قرآنِ کریم کی تکمیل اور حفظِ کلامِ پاک کی باوقار عربی سند برائے طلبہ",
      tarjama: "شعبہ ترجمۂ قرآنِ کریم و فہمِ قرآن کا نصاب مکمل کرنے کی مستند عربی سند برائے طلبہ",
      alimiyyah_first: "شعبہ درسِ نظامی کے سالِ اول کی تکمیل اور الشہادۃ العالمیۃ الاولیٰ فی العلوم الاسلامیہ والعربیہ کی باوقار سند برائے طلبہ",
      alimiyyah: "شعبہ درسِ نظامی و دورۂ حدیث شریف کی تکمیل اور الشہادۃ العالمیہ فی العلوم الاسلامیہ والعربیہ کی باوقار سند برائے طلبہ",
      tajweed: "علم القراءۃ والتجوید اور کتبِ درسیہ کی باضابطہ تکمیل کی باوقار عربی سند برائے طلبہ",
    },
    bodies: {
      nazera: (student, profile) => {
        const year = new Date().getFullYear();
        const principal = profile?.principal_name || "حضرت مولانا مفتی لطیف الرحمان";
        const madrasaName = profile?.name || "مدرسة مظهر العلوم للبنين والبنات";
        const location = [profile?.address, profile?.city].filter(Boolean).join(" ") || "جاگرام شوخدرہ مٹہ سوات";
        const address = student.current_address || student.permanent_address || "سوات";
        return `الحمد لله رب العالمين والعاقبة للمتقين والصلوة والسلام على سيد المرسلين وخاتم النبيين وعلى اله واصحابه واتباعه اجمعين وبعد<br/>
فيشهد مدير المدرسة <b>${principal}</b> بان الطالب <b>${student.full_name}</b> بن <b>${student.guardian_name || "—"}</b> من <b>${address}</b> قد اتم قراءة القرآن الحکیم کاملا ومکملا فی <b>${madrasaName}</b> ${location} عام ${year} ء واراد المدير المدرسه شهادة القرآن الحکیم ويوصيه بتقوى الله عز وجل وان يتلو القرآن الحکیم آناء الليل وآناء النهار وان يعمل باحكامه وان يعلمه غيرهم والله الموفق والمعين -`;
      },
      hifz: (student, profile) => {
        const year = new Date().getFullYear();
        const principal = profile?.principal_name || "حضرت مولانا مفتی لطیف الرحمان";
        const madrasaName = profile?.name || "مدرسة مظهر العلوم للبنين والبنات";
        const location = [profile?.address, profile?.city].filter(Boolean).join(" ") || "جاگرام شوخدرہ مٹہ سوات";
        const address = student.current_address || student.permanent_address || "سوات";
        return `الحمد لله رب العالمين والعاقبة للمتقين والصلوة والسلام على سيد المرسلين وخاتم النبيين وعلى اله واصحابه واتباعه اجمعين وبعد<br/>
فيشهد مدير المدرسة <b>${principal}</b> بان الطالب <b>${student.full_name}</b> بن <b>${student.guardian_name || "—"}</b> من <b>${address}</b> قد اتم قراءة القرآن الحکیم کاملا ومکملا فی <b>${madrasaName}</b> ${location} عام ${year} ء واراد المدير المدرسه شهادة القرآن الحکیم ويوصيه بتقوى الله عز وجل وان يتلو القرآن الحکیم آناء الليل وآناء النهار وان يعمل باحكامه وان يعلمه غيرهم والله الموفق والمعين -`;
      },
      tarjama: (student, profile) => {
        const year = new Date().getFullYear();
        const principal = profile?.principal_name || "حضرت مولانا مفتی لطیف الرحمان";
        const madrasaName = profile?.name || "مدرسة مظهر العلوم للبنين والبنات";
        const location = [profile?.address, profile?.city].filter(Boolean).join(" ") || "جاگرام شوخدرہ مٹہ سوات";
        const address = student.current_address || student.permanent_address || "سوات";
        return `الحمد لله رب العالمين والعاقبة للمتقين والصلوة والسلام على سيد المرسلين وخاتم النبيين وعلى اله واصحابه واتباعه اجمعين وبعد<br/>
فيشهد مدير المدرسة <b>${principal}</b> بان الطالب <b>${student.full_name}</b> ولد <b>${student.guardian_name || "—"}</b> من <b>${address}</b> قد اتم قراءة القرآن الحکیم کاملا ومکملا فی <b>${madrasaName}</b> ${location} عام ${year} ء واراد المدير المدرسه شهادة القرآن الحکیم ويوصيه بتقوى الله عز وجل وان يتلو القرآن الحکیم آناء الليل وآناء النهار وان يعمل باحكامه وان يعلمه غيره والله الموفق والمعين -`;
      },
      alimiyyah_first: (student, profile) => {
        const solarYear = new Date().getFullYear();
        const hijriYear = 1447;
        const madrasaName = profile?.name || "مدرسة مظهر العلوم للبنين والبنات";
        const location = [profile?.address, profile?.city].filter(Boolean).join(" ") || "جاگرام شوخدرہ مٹہ سوات";
        const address = student.current_address || student.permanent_address || "سوات";
        return `الحَمْدُ لِلهِ وَكَفَى وَسَلَامٌ عَلَى عِبَادِهِ الَّذِينَ اصْطَفَى اما بعد فَتَشْهَدُ رِئَاسَةُ المَدْرَسَة <b>${madrasaName}</b> الواقعه ببلدة ${location}<br/>
بِأَنَّ الاخَ الصَّالِحَ <b>${student.full_name}</b> وَلَدَ <b>${student.guardian_name || "—"}</b> مِن <b>${address}</b> قَدْ اتَمَّ الدِّرَاسَةَ النِّهَائِيَّةَ وَنَجَحَ فِي اخْتِبَارِهِ النِّهَائِي عَام ${hijriYear}ھ بِمَطَابِق ${solarYear}ء بِتَقْدِيرِ جَيِّدٍ جِدّاً<br/>
وَبِطَلَبِهِ تَمْنَحُ الرِّئَاسَةُ هَذِهِ الشَّهَادَةَ وَتُوصِيهِ ان يَخْشَى اللهَ سِرّاً وَعَلَانِيَةً وَيَتَّبِعَ السُّنَّةَ مُشْتَغِلاً بِنَشْرِ القُرْآنِ وَالحَدِيثِ وَالعُلُومِ الدِّينِيَّةِ مُقْتَفِياً لِآثَارِ السَّلَفِ الصَّالِحِينَ مُجْتَنِباً عَمَّا احْدَثَهُ المُبْتَدِعُونَ مِنَ الاخْتِرَاعِ فِي الدِّينِ عَاضّاً بِنَوَاجِذِهِ عَلَى مَا مَضَى عَلَيْهِ القُرُونُ المَشْهُودُ لَهَا بِالخَيْرِ مِنَ الصَّحَابَةِ وَالتَّابِعِينَ وَالأَئِمَّةِ المُجْتَهِدِينَ وَتَتَضَرَّعُ إِلَى اللهِ تَعَالَى ان يُوَفِّقَهُ لِخَيْرِ مَا يُحِبُّهُ وَيَرْضَاهُ وَاللهُ المُوَفِّقُ وَالمُعِينُ -`;
      },
      alimiyyah: (student, profile) => {
        const solarYear = new Date().getFullYear();
        const hijriYear = 1447;
        const madrasaName = profile?.name || "مدرسة مظهر العلوم للبنين والبنات";
        const location = [profile?.address, profile?.city].filter(Boolean).join(" ") || "جاگرام شوخدرہ مٹہ سوات";
        const address = student.current_address || student.permanent_address || "سوات";
        return `الحَمْدُ لِلهِ وَكَفَى وَسَلَامٌ عَلَى عِبَادِهِ الَّذِينَ اصْطَفَى اما بعد فَتَشْهَدُ رِئَاسَةُ المَدْرَسَة <b>${madrasaName}</b> الواقعه ببلدة ${location}<br/>
بِأَنَّ الاخَ الصَّالِحَ <b>${student.full_name}</b> وَلَدَ <b>${student.guardian_name || "—"}</b> مِن <b>${address}</b> قَدْ اتَمَّ الدِّرَاسَةَ النِّهَائِيَّةَ وَنَجَحَ فِي اخْتِبَارِهِ النِّهَائِي عَام ${hijriYear}ھ بِمَطَابِق ${solarYear}ء بِتَقْدِيرِ مُمْتَاز<br/>
وَبِطَلَبِهِ تَمْنَحُ الرِّئَاسَةُ هَذِهِ الشَّهَادَةَ وَتُوصِيهِ ان يَخْشَى اللهَ سِرّاً وَعَلَانِيَةً وَيَتَّبِعَ السُّنَّةَ مُشْتَغِلاً بِنَشْرِ القُرْآنِ وَالحَدِيثِ وَالعُلُومِ الدِّينِيَّةِ مُقْتَفِياً لِآثَارِ السَّلَفِ الصَّالِحِينَ مُجْتَنِباً عَمَّا احْدَثَهُ المُبْتَدِعُونَ مِنَ الاخْتِرَاعِ فِي الدِّينِ عَاضّاً بِنَوَاجِذِهِ عَلَى مَا مَضَى عَلَيْهِ القُرُونُ المَشْهُودُ لَهَا بِالخَيْرِ مِنَ الصَّحَابَةِ وَالتَّابِعِينَ وَالأَئِمَّةِ المُجْتَهِدِينَ وَتَتَضَرَّعُ إِلَى اللهِ تَعَالَى ان يُوَفِّقَهُ لِخَيْرِ مَا يُحِبُّهُ وَيَرْضَاهُ وَاللهُ المُوَفِّقُ وَالمُعِينُ -`;
      },
      nazera: (student, profile) => {
        const year = new Date().getFullYear();
        const principal = profile?.principal_name || "حضرت مولانا مفتی لطیف الرحمان";
        const madrasaName = profile?.name || "مدرسة مظهر العلوم للبنين والبنات";
        const location = [profile?.address, profile?.city].filter(Boolean).join(" ") || "جاگرام شوخدرہ مٹہ سوات";
        const address = student.current_address || student.permanent_address || "سوات";
        return `الحمد لله رب العالمين والعاقبة للمتقين والصلوة والسلام على سيد المرسلين وخاتم النبيين وعلى اله واصحابه واتباعه اجمعين وبعد<br/>
فيشهد مدير المدرسة <b>${principal}</b> بان الطالب <b>${student.full_name}</b> ولد <b>${student.guardian_name || "—"}</b> من <b>${address}</b> قد اتم قراءة القرآن الحکیم کاملا ومکملا فی <b>${madrasaName}</b> ${location} عام ${year} ء واراد المدير المدرسه شهادة القرآن الحکیم ويوصيه بتقوى الله عز وجل وان يتلو القرآن الحکیم آناء الليل وآناء النهار وان يعمل باحكامه وان يعلمه غيره والله الموفق والمعين -`;
      },
      tajweed: (student) => {
        const year = new Date().getFullYear();
        return `الحمد لله الذى نزل على عبده الكتاب تنزيلاً وامرنا بقراءة القرآن ترتيلاً والصلوة والسلام على من بلّغه وكمّله تكميلاً - وبعد<br/>
فان جامعة مظاهرالعلوم (للبنين والبنات) مٹہ سوات الباکستان من احدى للمدارس الاسلامیہ الکبریٰ فی باکستان، التى تخدم الاسلام و تقوم بهمةٍ تدریس العلوم الاسلامیہ و نشرها تحفيظ القرآن الكريم و تجويده و تربیہ جیل صالح من المتخرجين كل عام و قد التحق بها فى قسم التجويد اخونا فى <b>${student.full_name}</b> ولد <b>${student.guardian_name || "—"}</b> عام ${year} و قد نجح فى اختبار شهادة التجويد النهائى عام ${year} بتقدير ممتاز والجامعة اذ تمنحه هذه الشهادة توصيه بتقوى الله سبحانه و تعالىٰ و اتباع ما عليه اهل السنة والجماعة والقيام بواجبه الدينى من بث الدعوة الاسلاميه والدفاع عن محيا الاسلام الباسم والله تعالى يوفقه و ايانا جميعاً -`;
      },
    },
    curriculumBooks: [
      "معلم التجويد",
      "المقدمة الجزرية",
      "تفهيم الوقوف",
      "علوم القراءات",
    ],
    dua: "بارک اللّٰہ فی علمہٖ وعملہٖ فی الدارین",
  },
  female: {
    label: "طالبات (بنات)",
    genderTag: "برائے طالبہ",
    guardianRel: "بنت",
    studentLabel: "طالبہ",
    titles: {
      nazera: "شَهَادَةُ خَتْمِ القُرْآنِ الكَرِيمِ (بنات ناظرہ)",
      hifz: "شَهَادَةُ حِفْظِ القُرْآنِ الكَرِيمِ (بنات حفظ)",
      tarjama: "شَهَادَةُ تَرْجَمَةِ القُرْآنِ الكَرِيمِ (بنات ترجمہ)",
      alimiyyah_first: "شَهَادَةُ العَالِمِيَّةِ الاولى (عالمیہ اول بنات)",
      alimiyyah: "شَهَادَةُ العَالِمِيَّة (عالمیہ بنات)",
      tajweed: "شَهَادَةُ التجويد والقراءة (بنات تجوید)",
    },
    descriptions: {
      nazera: "شعبہ ناظرۂ قرآنِ کریم کی تکمیل اور تلاوت و ختمِ کلامِ پاک کی مستند عربی سند برائے طالبات",
      hifz: "شعبہ تحفیظِ قرآنِ کریم کی تکمیل اور حفظِ کلامِ پاک کی باوقار عربی سند برائے طالبات",
      tarjama: "شعبہ ترجمۂ قرآنِ کریم و فہمِ قرآن کا نصاب مکمل کرنے کی مستند عربی سند برائے طالبات",
      alimiyyah_first: "شعبہ درسِ نظامی کے سالِ اول کی تکمیل اور الشہادۃ العالمیۃ الاولیٰ فی العلوم الاسلامیہ والعربیہ کی باوقار سند برائے طالبات",
      alimiyyah: "شعبہ درسِ نظامی و دورۂ حدیث شریف کی تکمیل اور الشہادۃ العالمیہ فی العلوم الاسلامیہ والعربیہ کی باوقار سند برائے طالبات",
      tajweed: "علم القراءۃ والتجوید اور کتبِ درسیہ کی باضابطہ تکمیل کی باوقار عربی سند برائے طالبات",
    },
    bodies: {
      nazera: (student, profile) => {
        const year = new Date().getFullYear();
        const principal = profile?.principal_name || "حضرت مولانا مفتی لطیف الرحمان";
        const madrasaName = profile?.name || "مدرسة مظهر العلوم للبنين والبنات";
        const location = [profile?.address, profile?.city].filter(Boolean).join(" ") || "جاگرام شوخدرہ مٹہ سوات";
        const address = student.current_address || student.permanent_address || "سوات";
        return `الحمد لله رب العالمين والعاقبة للمتقين والصلوة والسلام على سيد المرسلين وخاتم النبيين وعلى اله واصحابه واتباعه اجمعين وبعد<br/>
فيشهد مدير المدرسة <b>${principal}</b> بان الطالبة <b>${student.full_name}</b> بنت <b>${student.guardian_name || "—"}</b> من <b>${address}</b> قد اتمت قراءة القرآن الحکیم کاملا ومکملا فی <b>${madrasaName}</b> ${location} عام ${year} ء واراد المدير المدرسه شهادة القرآن الحکیم ويوصيها بتقوى الله عز وجل وان تتلو القرآن الحکیم آناء الليل وآناء النهار وان تعمل باحكامه وان تعلمه غيرهن والله الموفق والمعين -`;
      },
      hifz: (student, profile) => {
        const year = new Date().getFullYear();
        const principal = profile?.principal_name || "حضرت مولانا مفتی لطیف الرحمان";
        const madrasaName = profile?.name || "مدرسة مظهر العلوم للبنين والبنات";
        const location = [profile?.address, profile?.city].filter(Boolean).join(" ") || "جاگرام شوخدرہ مٹہ سوات";
        const address = student.current_address || student.permanent_address || "سوات";
        return `الحمد لله رب العالمين والعاقبة للمتقين والصلوة والسلام على سيد المرسلين وخاتم النبيين وعلى اله واصحابه واتباعه اجمعين وبعد<br/>
فيشهد مدير المدرسة <b>${principal}</b> بان الطالبة <b>${student.full_name}</b> بنت <b>${student.guardian_name || "—"}</b> من <b>${address}</b> قد اتمت قراءة القرآن الحکیم کاملا ومکملا فی <b>${madrasaName}</b> ${location} عام ${year} ء واراد المدير المدرسه شهادة القرآن الحکیم ويوصيها بتقوى الله عز وجل وان تتلو القرآن الحکیم آناء الليل وآناء النهار وان تعمل باحكامه وان تعلمه غيرهن والله الموفق والمعين -`;
      },
      tarjama: (student, profile) => {
        const year = new Date().getFullYear();
        const principal = profile?.principal_name || "حضرت مولانا مفتی لطیف الرحمان";
        const madrasaName = profile?.name || "مدرسة مظهر العلوم للبنين والبنات";
        const location = [profile?.address, profile?.city].filter(Boolean).join(" ") || "جاگرام شوخدرہ مٹہ سوات";
        const address = student.current_address || student.permanent_address || "سوات";
        return `الحمد لله رب العالمين والعاقبة للمتقين والصلوة والسلام على سيد المرسلين وخاتم النبيين وعلى اله واصحابه واتباعه اجمعين وبعد<br/>
فيشهد مدير المدرسة <b>${principal}</b> بان الطالبة <b>${student.full_name}</b> بنت <b>${student.guardian_name || "—"}</b> من <b>${address}</b> قد اتمت قراءة القرآن الحکیم کاملا ومکملا فی <b>${madrasaName}</b> ${location} عام ${year} ء واراد المدير المدرسه شهادة القرآن الحکیم ويوصيها بتقوى الله عز وجل وان تتلو القرآن الحکیم آناء الليل وآناء النهار وان تعمل باحكامه وان تعلمه غيرهن والله الموفق والمعين -`;
      },
      alimiyyah_first: (student, profile) => {
        const solarYear = new Date().getFullYear();
        const hijriYear = 1447;
        const madrasaName = profile?.name || "مدرسة مظهر العلوم للبنين والبنات";
        const location = [profile?.address, profile?.city].filter(Boolean).join(" ") || "جاگرام شوخدرہ مٹہ سوات";
        const address = student.current_address || student.permanent_address || "سوات";
        return `الحَمْدُ لِلهِ وَكَفَى وَسَلَامٌ عَلَى عِبَادِهِ الَّذِينَ اصْطَفَى اما بعد فَتَشْهَدُ رِئَاسَةُ المَدْرَسَة <b>${madrasaName}</b> الواقعه ببلدة ${location}<br/>
بِأَنَّ الاخْتَ الصَّالِحَة <b>${student.full_name}</b> بِنْتِ <b>${student.guardian_name || "—"}</b> مِن <b>${address}</b> قَدْ اتَمَّتِ الدِّرَاسَةَ النِّهَائِيَّةَ وَنَجَحَتْ فِي اخْتِبَارِهَا النِّهَائِي عَام ${hijriYear}ھ بِمَطَابِق ${solarYear}ء بِتَقْدِيرِ جَيِّدٍ جِدّاً<br/>
وَبِطَلَبِهَا تَمْنَحُ الرِّئَاسَةُ هَذِهِ الشَّهَادَةَ وَتُوصِيهَا ان تَخْشَى اللهَ سِرّاً وَعَلَانِيَةً وَتَتَّبِعَ السُّنَّةَ مُشْتَغِلَةً بِنَشْرِ القُرْآنِ وَالحَدِيثِ وَالعُلُومِ الدِّينِيَّةِ مُقْتَفِيَةً لِآثَارِ السَّلَفِ الصَّالِحِينَ مُجْتَنِبَةً عَمَّا احْدَثَهُ المُبْتَدِعُونَ مِنَ الاخْتِرَاعِ فِي الدِّينِ عَاضَّةً بِنَوَاجِذِهَا عَلَى مَا مَضَى عَلَيْهِ القُرُونُ المَشْهُودُ لَهَا بِالخَيْرِ مِنَ الصَّحَابَةِ وَالتَّابِعِينَ وَالأَئِمَّةِ المُجْتَهِدِينَ وَتَتَضَرَّعُ إِلَى اللهِ تَعَالَى ان يُوَفِّقَهَا لِخَيْرِ مَا يُحِبُّهُ وَيَرْضَاهُ وَاللهُ المُوَفِّقُ وَالمُعِينُ -`;
      },
      alimiyyah: (student, profile) => {
        const solarYear = new Date().getFullYear();
        const hijriYear = 1447;
        const madrasaName = profile?.name || "مدرسة مظهر العلوم للبنين والبنات";
        const location = [profile?.address, profile?.city].filter(Boolean).join(" ") || "جاگرام شوخدرہ مٹہ سوات";
        const address = student.current_address || student.permanent_address || "سوات";
        return `الحَمْدُ لِلهِ وَكَفَى وَسَلَامٌ عَلَى عِبَادِهِ الَّذِينَ اصْطَفَى اما بعد فَتَشْهَدُ رِئَاسَةُ المَدْرَسَة <b>${madrasaName}</b> الواقعه ببلدة ${location}<br/>
بِأَنَّ الاخْتَ الصَّالِحَة <b>${student.full_name}</b> بِنْتِ <b>${student.guardian_name || "—"}</b> مِن <b>${address}</b> قَدْ اتَمَّتِ الدِّرَاسَةَ النِّهَائِيَّةَ وَنَجَحَتْ فِي اخْتِبَارِهَا النِّهَائِي عَام ${hijriYear}ھ بِمَطَابِق ${solarYear}ء بِتَقْدِيرِ مُمْتَاز<br/>
وَبِطَلَبِهَا تَمْنَحُ الرِّئَاسَةُ هَذِهِ الشَّهَادَةَ وَتُوصِيهَا ان تَخْشَى اللهَ سِرّاً وَعَلَانِيَةً وَتَتَّبِعَ السُّنَّةَ مُشْتَغِلَةً بِنَشْرِ القُرْآنِ وَالحَدِيثِ وَالعُلُومِ الدِّينِيَّةِ مُقْتَفِيَةً لِآثَارِ السَّلَفِ الصَّالِحِينَ مُجْتَنِبَةً عَمَّا احْدَثَهُ المُبْتَدِعُونَ مِنَ الاخْتِرَاعِ فِي الدِّينِ عَاضَّةً بِنَوَاجِذِهَا عَلَى مَا مَضَى عَلَيْهِ القُرُونُ المَشْهُودُ لَهَا بِالخَيْرِ مِنَ الصَّحَابَةِ وَالتَّابِعِينَ وَالأَئِمَّةِ المُجْتَهِدِينَ وَتَتَضَرَّعُ إِلَى اللهِ تَعَالَى ان يُوَفِّقَهَا لِخَيْرِ مَا يُحِبُّهُ وَيَرْضَاهُ وَاللهُ المُوَفِّقُ وَالمُعِينُ -`;
      },
      nazera: (student, profile) => {
        const year = new Date().getFullYear();
        const principal = profile?.principal_name || "حضرت مولانا مفتی لطیف الرحمان";
        const madrasaName = profile?.name || "مدرسة مظهر العلوم للبنين والبنات";
        const location = [profile?.address, profile?.city].filter(Boolean).join(" ") || "جاگرام شوخدرہ مٹہ سوات";
        const address = student.current_address || student.permanent_address || "سوات";
        return `الحمد لله رب العالمين والعاقبة للمتقين والصلوة والسلام على سيد المرسلين وخاتم النبيين وعلى اله واصحابه واتباعه اجمعين وبعد<br/>
فيشهد مدير المدرسة <b>${principal}</b> بان الطالبة <b>${student.full_name}</b> بنت <b>${student.guardian_name || "—"}</b> من <b>${address}</b> قد اتمت قراءة القرآن الحکیم کاملا ومکملا فی <b>${madrasaName}</b> ${location} عام ${year} ء واراد المدير المدرسه شهادة القرآن الحکیم ويوصيها بتقوى الله عز وجل وان تتلو القرآن الحکیم آناء الليل وآناء النهار وان تعمل باحكامه وان تعلمه غيرهن والله الموفق والمعين -`;
      },
      tajweed: (student) => {
        const year = new Date().getFullYear();
        return `الحمد لله الذى نزل على عبده الكتاب تنزيلاً وامرنا بقراءة القرآن ترتيلاً والصلوة والسلام على من بلّغه وكمّله تكميلاً - وبعد<br/>
فان جامعة مظاهرالعلوم (للبنين والبنات) مٹہ سوات الباکستان من احدى للمدارس الاسلامیہ الکبریٰ فی باکستان، التى تخدم الاسلام و تقوم بهمةٍ تدریس العلوم الاسلامیہ و نشرها تحفيظ القرآن الكريم و تجويده و تربیہ جیل صالح من المتخرجين كل عام و قد التحقت بها فى قسم التجويد اخوتنا فى <b>${student.full_name}</b> بنت <b>${student.guardian_name || "—"}</b> عام ${year} و قد نجحت فى اختبار شهادة التجويد النهائى عام ${year} بتقدير ممتاز والجامعة اذ تمنحه هذه الشهادة توصيه بتقوى الله سبحانه و تعالىٰ و اتباع ما عليه اهل السنة والجماعة والقيام بواجبه الدينى من بث الدعوة الاسلاميه والدفاع عن محيا الاسلام الباسم والله تعالى توفقه و ايانا جميعاً -`;
      },
    },
    curriculumBooks: [
      "معلم التجويد",
      "المقدمة الجزرية",
      "تفهيم الوقوف",
      "علوم القراءات",
    ],
    dua: "بارک اللّٰہ فی علمہا وعملہا فی الدارین",
  },
};

export const certificateTitles = certificateConfigs.male.titles;

const escapeHtml = (value) =>
  String(value ?? "—")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

// Unified Master Islamic Certificate Border SVG (Driven dynamically by Madrasa Brand Color)
export function getMasterBorderSvg(primaryColor = "#0f3d2e") {
  return `
<svg class="cert-border-svg" viewBox="0 0 1140 792" fill="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <!-- Simple, Dignified Classic Corner Accent -->
    <g id="corner-bracket">
      <path d="M 14 36 V 14 H 36" stroke="#c59837" stroke-width="2" fill="none"/>
      <rect x="18" y="18" width="12" height="12" fill="${primaryColor}" stroke="#c59837" stroke-width="0.8"/>
      <circle cx="24" cy="24" r="2.2" fill="#e2be67"/>
    </g>
  </defs>

  <!-- Layer 1: Thin Outer Gold Line -->
  <rect x="12" y="12" width="1116" height="768" rx="2" fill="none" stroke="#c59837" stroke-width="1.2"/>

  <!-- Layer 2: Main Classic Primary Border (Clean, Dynamic Brand Color from Settings) -->
  <rect x="18" y="18" width="1104" height="756" rx="2" fill="none" stroke="${primaryColor}" stroke-width="3.5"/>

  <!-- Layer 3: Inner Gold Separation Line -->
  <rect x="25" y="25" width="1090" height="742" fill="none" stroke="#c59837" stroke-width="1"/>

  <!-- Layer 4: Delicate Interior Dotted Line -->
  <rect x="30" y="30" width="1080" height="732" fill="none" stroke="${primaryColor}" stroke-width="0.75" stroke-dasharray="6,4"/>

  <!-- Layer 5: Inner Thin Gold Hairline -->
  <rect x="35" y="35" width="1070" height="722" fill="none" stroke="#c59837" stroke-width="0.75"/>

  <!-- 4 Corner Accents -->
  <use href="#corner-bracket"/>
  <use href="#corner-bracket" transform="translate(1140, 0) scale(-1, 1)"/>
  <use href="#corner-bracket" transform="translate(0, 792) scale(1, -1)"/>
  <use href="#corner-bracket" transform="translate(1140, 792) scale(-1, -1)"/>
</svg>
`;
}

function certificateHtml(student, type, gender = "male", profile, certificate, qrDataUrl, origin = "") {
  const primaryColor = /^#[0-9a-f]{6}$/i.test(profile?.primary_color || "")
    ? profile.primary_color
    : "#0f3d2e";
  const sidebarColor = /^#[0-9a-f]{6}$/i.test(profile?.sidebar_color || "")
    ? profile.sidebar_color
    : "#123829";

  const config = certificateConfigs[gender] || certificateConfigs.male;
  const title = config.titles[type];
  if (!title || !config.bodies[type]) {
    throw new Error("Invalid certificate type or gender.");
  }

  const isTajweed = type === "tajweed";
  const isNazera = type === "nazera";
  const isHifz = type === "hifz";
  const isTarjama = type === "tarjama";
  const isAlimiyyah = type === "alimiyyah";
  const isAlimiyyahFirst = type === "alimiyyah_first";
  const isAlimiyyahAny = isAlimiyyah || isAlimiyyahFirst;
  const isCustomSanad = isTajweed || isNazera || isHifz || isTarjama || isAlimiyyahAny;

  const logoUrl = profile?.logo ? escapeHtml(getMediaUrl(profile.logo)) : "";
  const logo = logoUrl
    ? `<img src="${logoUrl}" alt="Logo" class="logo-img" />`
    : `<div class="logo-fallback">❖</div>`;
  const watermark = logoUrl
    ? `<img src="${logoUrl}" alt="" class="watermark" />`
    : `<div class="watermark watermark-symbol">❖</div>`;
  
  const rawAddress = [profile?.address, profile?.city].filter(Boolean).join(" · ");
  const regNumber = profile?.registration_number || "22388-89";
  const phone = profile?.phone || "0345 5738298";
  const issueDate =
    certificate.issued_on ||
    new Intl.DateTimeFormat("en-CA").format(new Date());

  const safeStudent = Object.fromEntries(
    Object.entries(student || {}).map(([key, value]) => [key, escapeHtml(value)]),
  );

  const styles = `
    @font-face {
      font-family: "Almarai";
      src: url("${origin}/fonts/Almarai-Regular.ttf") format("truetype");
      font-weight: 400;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "Almarai";
      src: url("${origin}/fonts/Almarai-ExtraBold.ttf") format("truetype");
      font-weight: 700 800 900;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "Almarai-ExtraBold";
      src: url("${origin}/fonts/Almarai-ExtraBold.ttf") format("truetype");
      font-weight: 400 700 800 900;
      font-style: normal;
      font-display: swap;
    }
    ${getPrintThemeCss(profile)}
    @page {
      size: A4 landscape;
      margin: 4mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      background: transparent;
      color: ${primaryColor};
      font-family: "Almarai", serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .cert-container {
      position: relative;
      width: 287mm;
      min-height: 200mm;
      margin: 0 auto;
      background: transparent;
      /* Generous balanced padding for the simple clean border */
      padding: 12mm 18mm 12mm;
      text-align: center;
      overflow: hidden;
      font-family: "Almarai", serif;
      box-sizing: border-box;
    }

    /* Unified Master Border Frame SVG */
    .cert-border-svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 2;
    }

    /* Watermark Background - Prominently Visible & Refined */
    .watermark {
      position: absolute;
      z-index: 1;
      top: 52%;
      left: 50%;
      width: 125mm;
      height: 125mm;
      transform: translate(-50%, -50%);
      object-fit: contain;
      opacity: 0.14;
      filter: saturate(1.15) contrast(1.05);
      pointer-events: none;
    }
    .watermark-symbol {
      display: grid;
      place-items: center;
      color: ${primaryColor};
      font-size: 85mm;
      opacity: 0.12;
      font-family: "Almarai", serif;
    }

    /* Content Area */
    .content-wrapper {
      position: relative;
      z-index: 3;
      font-family: "Almarai", serif;
    }

    /* Header with Madrasa Branding & Seal */
    .header {
      display: grid;
      grid-template-columns: 22mm 1fr 22mm;
      align-items: center;
      margin-top: 1mm;
      border-bottom: 0.35mm double #c59837;
      padding-bottom: 1.5mm;
    }
    .header-logo-container {
      display: flex;
      justify-content: flex-start;
    }
    .logo-img, .logo-fallback {
      display: grid;
      width: 20mm;
      height: 20mm;
      place-items: center;
      border: 0.45mm solid #c59837;
      border-radius: 50%;
      object-fit: contain;
      background: #ffffff;
      color: ${primaryColor};
      font-size: 9mm;
      box-shadow: 0 0 0 1mm rgba(197, 152, 55, 0.12);
    }
    .header-center h1 {
      margin: 0;
      font-size: 7.2mm;
      color: ${primaryColor};
      font-weight: 700;
      line-height: 1.35;
      font-family: "Almarai", serif;
      letter-spacing: 0.2px;
    }
    .header-meta-line {
      margin-top: 0.8mm;
      font-size: 2.7mm;
      color: #4b5563;
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 3.5mm;
      font-family: "Almarai", serif;
    }
    .header-seal-container {
      display: flex;
      justify-content: flex-end;
    }
    .seal-badge {
      width: 20mm;
      height: 20mm;
      border: 0.45mm solid ${primaryColor};
      border-radius: 50%;
      display: grid;
      place-items: center;
      padding: 1.1mm;
      background: transparent;
      box-shadow: 0 0 0 1mm rgba(197, 152, 55, 0.12);
    }
    .seal-inner {
      width: 100%;
      height: 100%;
      border: 0.3mm dashed #c59837;
      border-radius: 50%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: ${primaryColor};
      font-size: 2.3mm;
      font-weight: 700;
      line-height: 1.3;
      font-family: "Almarai", serif;
    }
    .seal-inner small {
      font-size: 1.8mm;
      color: #c59837;
    }

    /* Title & Plaque */
    .title-section {
      margin: 2mm auto 1.5mm;
    }
    .title-banner {
      display: inline-block;
      padding: 0.4mm 12mm;
      position: relative;
    }
    .banner-border-top, .banner-border-bottom {
      height: 0.4mm;
      background: linear-gradient(90deg, transparent, #c59837 20%, ${primaryColor} 50%, #c59837 80%, transparent);
    }
    .title-content {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 3mm;
      padding: 0.6mm 0;
    }
    .title-text {
      margin: 0;
      font-size: 8.2mm;
      font-weight: 700;
      color: #b91c1c;
      letter-spacing: 0.3px;
      font-family: "Almarai", serif;
      line-height: 1.3;
    }
    .title-wing {
      color: #c59837;
      font-size: 3.2mm;
    }
    .subtitle {
      margin: 0.8mm 0 0;
      color: ${isAlimiyyahAny ? primaryColor : "#8b6a2c"};
      font-size: 3.5mm;
      font-weight: 700;
      font-family: "Almarai", serif;
    }

    /* Student Highlight Underline */
    .student-highlight {
      margin: 1.5mm auto 1.2mm;
    }
    .student-box {
      display: inline-flex;
      align-items: center;
      gap: 3.5mm;
      border-bottom: 0.35mm double #c59837;
      background: transparent;
      padding: 0.5mm 8mm;
      font-family: "Almarai", serif;
    }
    .student-tag {
      color: #8b6a2c;
      font-size: 3.5mm;
      font-weight: 700;
      font-family: "Almarai", serif;
    }
    .student-name {
      color: #0f3d2e;
      font-size: 5.6mm;
      font-weight: 700;
      font-family: "Almarai", serif;
      line-height: 1.35;
    }
    .guardian-sep {
      color: #c59837;
      font-size: 3.5mm;
    }
    .guardian-text {
      color: #174c3c;
      font-size: 3.5mm;
      font-family: "Almarai", serif;
    }

    /* Certificate Body Container */
    .cert-body-box {
      max-width: 236mm;
      margin: 1.5mm auto 1.8mm;
      font-family: "Almarai", serif;
    }

    /* Kalma / Bismillah at top of content body */
    .bismillah-wrapper {
      margin: 1.2mm auto 1.2mm;
      display: flex;
      justify-content: center;
    }
    .bismillah-frame {
      display: inline-flex;
      align-items: center;
      gap: 2.5mm;
      padding: 0.3mm 8mm;
      border-bottom: 0.35mm double #c59837;
    }
    .bismillah-text {
      margin: 0;
      color: ${primaryColor};
      font-size: 5.2mm;
      font-weight: 700;
      letter-spacing: 0.5px;
      font-family: "Almarai", serif;
      line-height: 1.45;
    }
    .ornament-side {
      color: #c59837;
      font-size: 3.2mm;
    }

    /* Elegant, Readable Arabic Body Text */
    .cert-body {
      margin: 0;
      font-size: 4.1mm;
      line-height: 2.15;
      color: #1a3328;
      text-align: justify;
      text-align-last: center;
      font-family: "Almarai", serif;
    }
    /* Prominent ExtraBold Styling for Student Details (Highlighted in authentic crimson red) */
    .cert-body b, .cert-body strong {
      font-family: "Almarai-ExtraBold", "Almarai", serif;
      font-weight: 800;
      color: #b91c1c;
      padding: 0 0.6mm;
    }
    .student-name, .student-highlight b {
      font-family: "Almarai-ExtraBold", "Almarai", serif;
      font-weight: 800;
      color: #b91c1c;
    }
    .meta-val, .cert-meta-grid b, .cert-meta-grid strong {
      font-family: "Almarai-ExtraBold", "Almarai", serif;
      font-weight: 800;
      color: ${primaryColor};
    }

    /* Tajweed Curriculum Books */
    .tajweed-curriculum-block {
      margin: 2mm auto 1.5mm;
      max-width: 224mm;
      text-align: center;
    }
    .tajweed-books-heading {
      margin: 0 0 1.2mm;
      font-size: 3.3mm;
      color: ${primaryColor};
      font-weight: 700;
      font-family: "Almarai", serif;
    }
    .tajweed-books-row {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 12mm;
    }
    .tajweed-book-title {
      color: #991b1b;
      font-size: 4.8mm;
      font-weight: 700;
      font-family: "Almarai", serif;
      letter-spacing: 0.3px;
    }

    /* AUTHENTIC SANAD INFO BAR - CLEAR & PROPORTIONATE */
    .cert-meta-grid {
      display: flex;
      justify-content: space-around;
      align-items: center;
      max-width: 224mm;
      margin: 2mm auto 1.8mm;
      padding: 1.4mm 4mm;
      border-top: 0.35mm dotted #c59837;
      border-bottom: 0.35mm dotted #c59837;
      font-family: "Almarai", serif;
    }
    .meta-item {
      border: none;
      background: transparent;
      padding: 0 2mm;
      display: flex;
      align-items: baseline;
      gap: 1.8mm;
      font-family: "Almarai", serif;
    }
    .meta-label {
      font-size: 3.3mm;
      color: ${primaryColor};
      font-weight: 700;
      font-family: "Almarai", serif;
    }
    .meta-val {
      font-size: 3.6mm;
      color: ${primaryColor};
      font-weight: 700;
      font-family: "Almarai", serif;
      border-bottom: 0.25mm dashed #c59837;
      padding: 0 1.5mm 0.3mm;
    }

    /* PROMINENT QR VERIFICATION SECTION */
    .verification-center-wrapper {
      margin: 2mm auto 1.6mm;
      display: flex;
      justify-content: center;
      position: relative;
      z-index: 4;
    }
    .verification-center-box {
      display: inline-flex;
      align-items: center;
      gap: 3.5mm;
      border: 0.35mm dotted #c59837;
      background: transparent;
      padding: 1.2mm 4.5mm 1.2mm 3.5mm;
      border-radius: 1.5mm;
      direction: ltr;
      text-align: left;
      box-shadow: 0 0.5mm 1.5mm rgba(0, 0, 0, 0.03);
    }
    .qr-code-img {
      width: 17mm;
      height: 17mm;
      display: block;
      border: 0.3mm solid #c59837;
      padding: 0.4mm;
      background: #ffffff;
      border-radius: 1mm;
    }
    .v-divider {
      width: 0.35mm;
      height: 15mm;
      background: linear-gradient(180deg, transparent, #c59837 20%, #c59837 80%, transparent);
    }
    .verification-text {
      display: flex;
      flex-direction: column;
      gap: 0.4mm;
    }
    .v-title-row {
      display: flex;
      align-items: center;
      gap: 2mm;
    }
    .v-badge {
      font-size: 1.8mm;
      font-weight: 800;
      letter-spacing: 0.4px;
      color: ${primaryColor};
      background: #f1ebd8;
      border: 0.2mm solid #c59837;
      padding: 0.3mm 1.4mm;
      border-radius: 0.6mm;
    }
    .v-title {
      font-size: 2.3mm;
      color: #8b6a2c;
      font-weight: 700;
      direction: rtl;
      font-family: "Almarai", serif;
    }
    .v-serial {
      font-family: monospace;
      font-size: 2.9mm;
      color: ${primaryColor};
      font-weight: 800;
      letter-spacing: 0.3px;
    }
    .v-scan {
      font-size: 1.8mm;
      color: #666;
      direction: rtl;
      text-align: right;
      font-family: "Almarai", serif;
    }

    /* Dua Placement */
    .dua-wrapper {
      margin: 1.6mm auto 0;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 3mm;
      position: relative;
      z-index: 4;
    }
    .dua-text {
      margin: 0;
      color: #8b6a2c;
      font-size: 3.5mm;
      font-weight: 700;
      font-family: "Almarai", serif;
      line-height: 1.35;
    }
    .dua-symbol {
      color: #c59837;
      font-size: 2.6mm;
    }

    /* Prominent Signatures Row */
    .signatures-row {
      position: absolute;
      right: ${isAlimiyyahAny ? "32mm" : "24mm"};
      bottom: 14mm;
      left: ${isAlimiyyahAny ? "32mm" : "24mm"};
      display: grid;
      grid-template-columns: repeat(${isTajweed ? "4" : isAlimiyyahAny ? "2" : "3"}, 1fr);
      gap: ${isTajweed ? "16mm" : isAlimiyyahAny ? "40mm" : "24mm"};
      text-align: center;
      z-index: 5;
      font-family: "Almarai", serif;
    }
    .sig-block {
      padding-top: 2mm;
    }
    .sig-line {
      border-top: 0.6mm solid ${primaryColor};
      margin-bottom: 2mm;
      width: 100%;
    }
    .sig-title {
      margin: 0;
      font-size: 3.8mm;
      color: ${primaryColor};
      font-weight: 700;
      font-family: "Almarai", serif;
      line-height: 1.45;
      white-space: nowrap;
    }
  `;

  const certificateDisplayTitle = isTajweed
    ? "شَهَادَةُ التجويد والقراءة"
    : isHifz
    ? "شَهَادَةُ حِفْظِ القُرْآنِ الكَرِيمِ"
    : isNazera
    ? "شَهَادَةُ خَتْمِ القُرْآنِ الكَرِيمِ"
    : isTarjama
    ? "شَهَادَةُ تَرْجَمَةِ القُرْآنِ الكَرِيمِ"
    : isAlimiyyahFirst
    ? "شَهَادَةُ العَالِمِيَّةِ الاولى"
    : isAlimiyyah
    ? "شَهَادَةُ العَالِمِيَّة"
    : escapeHtml(title);

  const certificateSubtitle = isTajweed
    ? `(${gender === "female" ? "بنات تجوید" : "بنین تجوید"})`
    : isHifz
    ? `(${gender === "female" ? "بنات حفظ" : "بنین حفظ"})`
    : isNazera
    ? `(${gender === "female" ? "بنات ناظرہ" : "بنین ناظرہ"})`
    : isTarjama
    ? `(${gender === "female" ? "بنات ترجمہ" : "بنین ترجمہ"})`
    : isAlimiyyahFirst
    ? `فِي العُلُومِ الإِسْلَامِيَّةِ وَالعَرَبِيَّة (${gender === "female" ? "عالمیہ اول بنات" : "عالمیہ اول بنین"})`
    : isAlimiyyah
    ? `فِي العُلُومِ الإِسْلَامِيَّةِ وَالعَرَبِيَّة (${gender === "female" ? "عالمیہ بنات" : "عالمیہ بنین"})`
    : "الحمد للّٰہ رب العالمین والصلوٰۃ والسلام علیٰ رسولہ الکریم";

  return `<!doctype html>
<html lang="ur" dir="rtl">
<head>
  <meta charset="utf-8"/>
  <title>${escapeHtml(title)} — ${escapeHtml(student.full_name)}</title>
  <style>${styles}</style>
</head>
<body>
  <main class="cert-container">
    <!-- Unified Master Vector Islamic Border Frame -->
    ${getMasterBorderSvg(primaryColor)}

    <!-- Watermark Background -->
    ${watermark}

    <!-- Content Area -->
    <div class="content-wrapper">
      <!-- Header with Madrasa Branding & Seal (Guaranteed clearance below top frame & crest) -->
      <header class="header">
        <div class="header-logo-container">${logo}</div>
        <div class="header-center">
          <h1>${escapeHtml(profile?.name || "مدرسہ مظہر العلوم (للبنین والبنات)")}</h1>
          <div class="header-meta-line">
            <span>${escapeHtml(rawAddress || "جاگرام شوخدرہ مٹہ سوات")}</span>
            <span>·</span>
            <span>رابطہ: <strong dir="ltr">${escapeHtml(phone)}</strong></span>
            <span>·</span>
            <span>رجسٹریشن: <strong dir="ltr">${escapeHtml(regNumber)}</strong></span>
          </div>
        </div>
        <div class="header-seal-container">
          <div class="seal-badge">
            <div class="seal-inner">
              <span>سند و تصدیق</span>
              <small>ادارہ ہٰذا</small>
            </div>
          </div>
        </div>
      </header>

      <!-- Title & Subtitle -->
      <div class="title-section">
        <div class="title-banner">
          <div class="banner-border-top"></div>
          <div class="title-content">
            <span class="title-wing right">❖───</span>
            <h2 class="title-text">${certificateDisplayTitle}</h2>
            <span class="title-wing left">───❖</span>
          </div>
          <div class="banner-border-bottom"></div>
        </div>
        <p class="subtitle">${certificateSubtitle}</p>
      </div>

      <!-- Student Name & Guardian Cartouche (Shown for Standard Certificates) -->
      ${
        !isCustomSanad
          ? `
      <div class="student-highlight">
        <div class="student-box">
          <span class="student-tag">${config.studentLabel}:</span>
          <span class="student-name">${escapeHtml(student.full_name)}</span>
          <span class="guardian-sep">|</span>
          <span class="guardian-text">${config.guardianRel}: <b>${escapeHtml(student.guardian_name || "—")}</b></span>
        </div>
      </div>
      `
          : ""
      }

      <!-- Main Body Text (Gender-tailored) with Bismillah at the top of content body -->
      <div class="cert-body-box">
        <div class="bismillah-wrapper">
          <div class="bismillah-frame">
            <span class="ornament-side">۞</span>
            <p class="bismillah-text">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ</p>
            <span class="ornament-side">۞</span>
          </div>
        </div>
        <p class="cert-body">${config.bodies[type](safeStudent, profile)}</p>
      </div>

      <!-- Curriculum Books Section: PURE CALLIGRAPHIC TEXT (NO RECTANGLES) -->
      ${
        isTajweed
          ? `
      <div class="tajweed-curriculum-block">
        <p class="tajweed-books-heading">الكتب الدرسية التى ${gender === "female" ? "قراءتها" : "قرأها"} فى علم القراءة والتجويد -</p>
        <div class="tajweed-books-row">
          <span class="tajweed-book-title">معلم التجويد</span>
          <span class="tajweed-book-title">المقدمة الجزرية</span>
          <span class="tajweed-book-title">تفهيم الوقوف</span>
          <span class="tajweed-book-title">علوم القراءات</span>
        </div>
      </div>
      `
          : ""
      }

      <!-- REDESIGNED METADATA: AUTHENTIC SANAD INFO BAR (NO RECTANGLES) -->
      <div class="cert-meta-grid">
        <div class="meta-item">
          <span class="meta-label">رقم الشهادة:</span>
          <strong class="meta-val" dir="ltr">${escapeHtml(certificate.serial_number)}</strong>
        </div>
        <div class="meta-item">
          <span class="meta-label">${isTajweed || isNazera || isHifz || isTarjama || isAlimiyyahAny ? "الدرجات:" : "جماعت / شعبہ:"}</span>
          <strong class="meta-val">${isTajweed ? "۵۵۰ (ممتاز)" : isNazera || isHifz || isTarjama ? "۱۰۰ (ممتاز)" : isAlimiyyahFirst ? "جيد جدا (العالمية الاولى)" : isAlimiyyah ? "ممتاز (العالمية)" : escapeHtml(student.class_name || "—")}</strong>
        </div>
        <div class="meta-item">
          <span class="meta-label">تاريخ الاصدار:</span>
          <strong class="meta-val" dir="ltr">${escapeHtml(issueDate)}</strong>
        </div>
        <div class="meta-item">
          <span class="meta-label">${isCustomSanad ? "الرقم التسجيلي:" : "سند رجسٹریشن:"}</span>
          <strong class="meta-val" dir="ltr">${escapeHtml(student.registration_number)}</strong>
        </div>
      </div>

      <!-- Enlarged, Prominent Security QR Verification Center Box -->
      <div class="verification-center-wrapper">
        <div class="verification-center-box">
          <img src="${escapeHtml(qrDataUrl)}" alt="Verification QR Code" class="qr-code-img" />
          <div class="v-divider"></div>
          <div class="verification-text">
            <div class="v-title-row">
              <span class="v-badge">SECURITY QR</span>
              <span class="v-title">تصدیقِ سند و اصلیت</span>
            </div>
            <strong class="v-serial" dir="ltr">${escapeHtml(certificate.serial_number)}</strong>
            <span class="v-scan">آن لائن تصدیق کے لیے کیو آر کوڈ اسکین کریں</span>
          </div>
        </div>
      </div>

      <!-- Dua Invocation -->
      <div class="dua-wrapper">
        <span class="dua-symbol">✦</span>
        <p class="dua-text">${config.dua}</p>
        <span class="dua-symbol">✦</span>
      </div>
    </div>

    <!-- Signatures Row (Positioned at 18mm from bottom, comfortably clearing bottom frame) -->
    ${
      isTajweed
        ? `
    <div class="signatures-row">
      <div class="sig-block">
        <div class="sig-line"></div>
        <p class="sig-title">توقيع المدرس</p>
      </div>
      <div class="sig-block">
        <div class="sig-line"></div>
        <p class="sig-title">توقيع رئيس المدرسين</p>
      </div>
      <div class="sig-block">
        <div class="sig-line"></div>
        <p class="sig-title">توقيع المدير</p>
      </div>
      <div class="sig-block">
        <div class="sig-line"></div>
        <p class="sig-title">ختم الجامعة</p>
      </div>
    </div>
    `
        : isNazera || isHifz || isTarjama
        ? `
    <div class="signatures-row">
      <div class="sig-block">
        <div class="sig-line"></div>
        <p class="sig-title">ختم المدرسة</p>
      </div>
      <div class="sig-block">
        <div class="sig-line"></div>
        <p class="sig-title">توقيع الاستاذ</p>
      </div>
      <div class="sig-block">
        <div class="sig-line"></div>
        <p class="sig-title">توقيع المدير</p>
      </div>
    </div>
    `
        : isAlimiyyahAny
        ? `
    <div class="signatures-row">
      <div class="sig-block">
        <div class="sig-line"></div>
        <p class="sig-title">توقيعات الاساتذة</p>
      </div>
      <div class="sig-block">
        <div class="sig-line"></div>
        <p class="sig-title">توقيع رئيس المدرسة وختمه</p>
      </div>
    </div>
    `
        : `
    <div class="signatures-row">
      <div class="sig-block">
        <div class="sig-line"></div>
        <p class="sig-title">دستخط کلاس انچارج</p>
      </div>
      <div class="sig-block">
        <div class="sig-line"></div>
        <p class="sig-title">دستخط ناظمِ تعلیمات</p>
      </div>
      <div class="sig-block">
        <div class="sig-line"></div>
        <p class="sig-title">دستخط مہتمم / پرنسپل</p>
      </div>
    </div>
    `
    }
  </main>
</body>
</html>`;
}

export default function PrintStudentCertificateButton({
  student,
  certificateType,
  gender = "male",
  disabled = false,
}) {
  const effectiveGender = gender || student?.gender || "male";

  async function printCertificate() {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error(
        "سند پرنٹ نہیں ہو سکی",
        "براہِ کرم browser میں popups کی اجازت دیں۔",
      );
      return;
    }
    printWindow.document.write(
      "<title>سند تیار ہو رہی ہے</title><p style='font-family:sans-serif;padding:24px'>سند تیار ہو رہی ہے...</p>",
    );
    try {
      const profile = await getMadrasaProfile();
      const config = certificateConfigs[effectiveGender] || certificateConfigs.male;
      const title = config.titles[certificateType];
      if (!title) {
        throw new Error("سند کی قسم درست نہیں ہے۔");
      }

      const certificate = await getOrCreateIssuedStudentCertificate({
        student,
        certificateType,
        title,
        body: config.bodies[certificateType](student, profile),
        gender: effectiveGender,
      });

      const origin = window.location.origin;
      const verificationUrl = `${origin}/verify/certificate/${certificate.public_id}`;
      const primaryColor = /^#[0-9a-f]{6}$/i.test(profile?.primary_color || "")
        ? profile.primary_color
        : "#0f3d2e";
      const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
        width: 360,
        margin: 1,
        errorCorrectionLevel: "M",
        color: { dark: "#000000", light: "#ffffff" },
      });

      printWindow.document.open();
      printWindow.document.write(
        certificateHtml(
          student,
          certificateType,
          effectiveGender,
          profile,
          certificate,
          qrDataUrl,
          origin,
        ),
      );
      printWindow.document.close();
      printWindow.focus();

      // Ensure Arabic diploma fonts (Amiri / Noto Naskh Arabic) are fully loaded before triggering print dialog
      if (printWindow.document.fonts && printWindow.document.fonts.ready) {
        printWindow.document.fonts.ready
          .then(() => {
            window.setTimeout(() => printWindow.print(), 300);
          })
          .catch(() => {
            window.setTimeout(() => printWindow.print(), 600);
          });
      } else {
        window.setTimeout(() => printWindow.print(), 600);
      }
    } catch (error) {
      printWindow.close();
      toast.error(
        "سند پرنٹ نہیں ہو سکی",
        getApiErrorMessage(error, error?.message || "عمل مکمل نہیں ہو سکا۔"),
      );
    }
  }

  return (
    <Button
      type="button"
      onClick={printCertificate}
      disabled={disabled || !student || !certificateType}
      className="gap-2 font-medium"
    >
      <Award className="size-4" />
      <Printer className="size-4" />
      سند پرنٹ کریں ({effectiveGender === "female" ? "برائے طالبات" : "برائے طلبہ"})
    </Button>
  );
}

export function formatCustomBodyHtml(text) {
  if (!text) return "";
  let formatted = String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  formatted = formatted
    .replace(/&lt;b&gt;/gi, "<b>")
    .replace(/&lt;\/b&gt;/gi, "</b>")
    .replace(/&lt;strong&gt;/gi, "<strong>")
    .replace(/&lt;\/strong&gt;/gi, "</strong>")
    .replace(/&lt;span&gt;/gi, "<span>")
    .replace(/&lt;\/span&gt;/gi, "</span>")
    .replace(/&lt;br\s*\/?&gt;/gi, "<br/>");
  formatted = formatted.replace(/\r?\n/g, "<br/>");
  return formatted;
}

export function customCertificateHtml({
  title = "شَهَادَةُ تَقْدِيرٍ",
  subtitle = "",
  recipientName = "",
  guardianName = "",
  body = "",
  grade = "ممتاز",
  issueDate = "",
  identifier = "",
  serialNumber = "MAN-2026-000001",
  qrDataUrl = "",
  profile,
  origin = "",
  signatures = ["ختم ادارہ", "توقیع الاستاذ", "توقیع المدير"],
  dua = "بارک اللّٰہ فیہ وفی علمہٖ وعملہٖ فی الدارین",
}) {
  const primaryColor = /^#[0-9a-f]{6}$/i.test(profile?.primary_color || "")
    ? profile.primary_color
    : "#0f3d2e";

  const logoUrl = profile?.logo ? escapeHtml(getMediaUrl(profile.logo)) : "";
  const logo = logoUrl
    ? `<img src="${logoUrl}" alt="Logo" class="logo-img" />`
    : `<div class="logo-fallback">❖</div>`;
  const watermark = logoUrl
    ? `<img src="${logoUrl}" alt="" class="watermark" />`
    : `<div class="watermark watermark-symbol">❖</div>`;

  const rawAddress = [profile?.address, profile?.city]
    .filter(Boolean)
    .join(" · ");
  const regNumber = profile?.registration_number || "22388-89";
  const phone = profile?.phone || "0345 5738298";
  const effectiveIssueDate =
    issueDate || new Intl.DateTimeFormat("en-CA").format(new Date());

  const sigList =
    Array.isArray(signatures) && signatures.length > 0
      ? signatures
      : ["ختم ادارہ", "توقیع الاستاذ", "توقیع المدير"];
  const sigCount = sigList.length;
  const sigGap = sigCount === 2 ? "40mm" : sigCount === 4 ? "14mm" : "22mm";
  const sigSideMargin = sigCount === 2 ? "32mm" : "20mm";

  const styles = `
    @font-face {
      font-family: "Almarai";
      src: url("${origin}/fonts/Almarai-Regular.ttf") format("truetype");
      font-weight: 400;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "Almarai";
      src: url("${origin}/fonts/Almarai-ExtraBold.ttf") format("truetype");
      font-weight: 700 800 900;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "Almarai-ExtraBold";
      src: url("${origin}/fonts/Almarai-ExtraBold.ttf") format("truetype");
      font-weight: 400 700 800 900;
      font-style: normal;
      font-display: swap;
    }
    ${getPrintThemeCss(profile)}
    @page {
      size: A4 landscape;
      margin: 4mm;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      background: transparent;
      color: ${primaryColor};
      font-family: "Almarai", serif;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .cert-container {
      position: relative;
      width: 287mm;
      min-height: 200mm;
      margin: 0 auto;
      background: transparent;
      padding: 12mm 18mm 12mm;
      text-align: center;
      overflow: hidden;
      font-family: "Almarai", serif;
      box-sizing: border-box;
    }
    .cert-border-svg {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 2;
    }
    .watermark {
      position: absolute;
      z-index: 1;
      top: 52%;
      left: 50%;
      width: 125mm;
      height: 125mm;
      transform: translate(-50%, -50%);
      object-fit: contain;
      opacity: 0.14;
      filter: saturate(1.15) contrast(1.05);
      pointer-events: none;
    }
    .watermark-symbol {
      display: grid;
      place-items: center;
      color: ${primaryColor};
      font-size: 85mm;
      opacity: 0.12;
      font-family: "Almarai", serif;
    }
    .content-wrapper {
      position: relative;
      z-index: 3;
      font-family: "Almarai", serif;
    }
    .header {
      display: grid;
      grid-template-columns: 22mm 1fr 22mm;
      align-items: center;
      margin-top: 1mm;
      border-bottom: 0.35mm double #c59837;
      padding-bottom: 1.5mm;
    }
    .header-logo-container {
      display: flex;
      justify-content: flex-start;
    }
    .logo-img, .logo-fallback {
      display: grid;
      width: 20mm;
      height: 20mm;
      place-items: center;
      border: 0.45mm solid #c59837;
      border-radius: 50%;
      object-fit: contain;
      background: #ffffff;
      color: ${primaryColor};
      font-size: 9mm;
      box-shadow: 0 0 0 1mm rgba(197, 152, 55, 0.12);
    }
    .header-center h1 {
      margin: 0;
      font-size: 7.2mm;
      color: ${primaryColor};
      font-weight: 700;
      line-height: 1.35;
      font-family: "Almarai", serif;
      letter-spacing: 0.2px;
    }
    .header-meta-line {
      margin-top: 0.8mm;
      font-size: 2.7mm;
      color: #4b5563;
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 3.5mm;
      font-family: "Almarai", serif;
    }
    .header-seal-container {
      display: flex;
      justify-content: flex-end;
    }
    .seal-badge {
      width: 20mm;
      height: 20mm;
      border: 0.45mm solid ${primaryColor};
      border-radius: 50%;
      display: grid;
      place-items: center;
      padding: 1.1mm;
      background: transparent;
      box-shadow: 0 0 0 1mm rgba(197, 152, 55, 0.12);
    }
    .seal-inner {
      width: 100%;
      height: 100%;
      border: 0.3mm dashed #c59837;
      border-radius: 50%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: ${primaryColor};
      font-size: 2.3mm;
      font-weight: 700;
      line-height: 1.3;
      font-family: "Almarai", serif;
    }
    .seal-inner small {
      font-size: 1.8mm;
      color: #c59837;
    }
    .title-section {
      margin: 2mm auto 1.5mm;
    }
    .title-banner {
      display: inline-block;
      padding: 0.4mm 12mm;
      position: relative;
    }
    .banner-border-top, .banner-border-bottom {
      height: 0.4mm;
      background: linear-gradient(90deg, transparent, #c59837 20%, ${primaryColor} 50%, #c59837 80%, transparent);
    }
    .title-content {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 3mm;
      padding: 0.6mm 0;
    }
    .title-text {
      margin: 0;
      font-size: 8.2mm;
      font-weight: 700;
      color: #b91c1c;
      letter-spacing: 0.3px;
      font-family: "Almarai", serif;
      line-height: 1.3;
    }
    .title-wing {
      color: #c59837;
      font-size: 3.2mm;
    }
    .subtitle {
      margin: 0.8mm 0 0;
      color: #8b6a2c;
      font-size: 3.5mm;
      font-weight: 700;
      font-family: "Almarai", serif;
    }
    .student-highlight {
      margin: 1.5mm auto 1.2mm;
    }
    .student-box {
      display: inline-flex;
      align-items: center;
      gap: 3.5mm;
      border-bottom: 0.35mm double #c59837;
      background: transparent;
      padding: 0.5mm 8mm;
      font-family: "Almarai", serif;
    }
    .student-tag {
      color: #8b6a2c;
      font-size: 3.5mm;
      font-weight: 700;
      font-family: "Almarai", serif;
    }
    .student-name {
      color: #b91c1c;
      font-size: 5.6mm;
      font-weight: 800;
      font-family: "Almarai-ExtraBold", "Almarai", serif;
      line-height: 1.35;
    }
    .guardian-sep {
      color: #c59837;
      font-size: 3.5mm;
    }
    .guardian-text {
      color: #174c3c;
      font-size: 3.5mm;
      font-family: "Almarai", serif;
    }
    .cert-body-box {
      max-width: 236mm;
      margin: 1.5mm auto 1.8mm;
      font-family: "Almarai", serif;
    }
    .bismillah-wrapper {
      margin: 1.2mm auto 1.2mm;
      display: flex;
      justify-content: center;
    }
    .bismillah-frame {
      display: inline-flex;
      align-items: center;
      gap: 2.5mm;
      padding: 0.3mm 8mm;
      border-bottom: 0.35mm double #c59837;
    }
    .bismillah-text {
      margin: 0;
      color: ${primaryColor};
      font-size: 5.2mm;
      font-weight: 700;
      letter-spacing: 0.5px;
      font-family: "Almarai", serif;
      line-height: 1.45;
    }
    .ornament-side {
      color: #c59837;
      font-size: 3.2mm;
    }
    .cert-body {
      margin: 0;
      font-size: 4.1mm;
      line-height: 2.15;
      color: #1a3328;
      text-align: justify;
      text-align-last: center;
      font-family: "Almarai", serif;
    }
    .cert-body b, .cert-body strong {
      font-family: "Almarai-ExtraBold", "Almarai", serif;
      font-weight: 800;
      color: #b91c1c;
      padding: 0 0.6mm;
    }
    .cert-meta-grid {
      display: flex;
      justify-content: space-around;
      align-items: center;
      max-width: 224mm;
      margin: 2mm auto 1.8mm;
      padding: 1.4mm 4mm;
      border-top: 0.35mm dotted #c59837;
      border-bottom: 0.35mm dotted #c59837;
      font-family: "Almarai", serif;
    }
    .meta-item {
      border: none;
      background: transparent;
      padding: 0 2mm;
      display: flex;
      align-items: baseline;
      gap: 1.8mm;
      font-family: "Almarai", serif;
    }
    .meta-label {
      font-size: 3.3mm;
      color: ${primaryColor};
      font-weight: 700;
      font-family: "Almarai", serif;
    }
    .meta-val {
      font-size: 3.6mm;
      color: ${primaryColor};
      font-weight: 800;
      font-family: "Almarai-ExtraBold", "Almarai", serif;
      border-bottom: 0.25mm dashed #c59837;
      padding: 0 1.5mm 0.3mm;
    }
    .verification-center-wrapper {
      margin: 2mm auto 1.6mm;
      display: flex;
      justify-content: center;
      position: relative;
      z-index: 4;
    }
    .verification-center-box {
      display: inline-flex;
      align-items: center;
      gap: 3.5mm;
      border: 0.35mm dotted #c59837;
      background: transparent;
      padding: 1.2mm 4.5mm 1.2mm 3.5mm;
      border-radius: 1.5mm;
      direction: ltr;
      text-align: left;
      box-shadow: 0 0.5mm 1.5mm rgba(0, 0, 0, 0.03);
    }
    .qr-code-img {
      width: 17mm;
      height: 17mm;
      display: block;
      border: 0.3mm solid #c59837;
      padding: 0.4mm;
      background: #ffffff;
      border-radius: 1mm;
    }
    .v-divider {
      width: 0.35mm;
      height: 15mm;
      background: linear-gradient(180deg, transparent, #c59837 20%, #c59837 80%, transparent);
    }
    .verification-text {
      display: flex;
      flex-direction: column;
      gap: 0.4mm;
    }
    .v-title-row {
      display: flex;
      align-items: center;
      gap: 2mm;
    }
    .v-badge {
      font-size: 1.8mm;
      font-weight: 800;
      letter-spacing: 0.4px;
      color: ${primaryColor};
      background: #f1ebd8;
      border: 0.2mm solid #c59837;
      padding: 0.3mm 1.4mm;
      border-radius: 0.6mm;
    }
    .v-title {
      font-size: 2.3mm;
      color: #8b6a2c;
      font-weight: 700;
      direction: rtl;
      font-family: "Almarai", serif;
    }
    .v-serial {
      font-family: monospace;
      font-size: 2.9mm;
      color: ${primaryColor};
      font-weight: 800;
      letter-spacing: 0.3px;
    }
    .v-scan {
      font-size: 1.8mm;
      color: #666;
      direction: rtl;
      text-align: right;
      font-family: "Almarai", serif;
    }
    .dua-wrapper {
      margin: 1.6mm auto 0;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 3mm;
      position: relative;
      z-index: 4;
    }
    .dua-text {
      margin: 0;
      color: #8b6a2c;
      font-size: 3.5mm;
      font-weight: 700;
      font-family: "Almarai", serif;
      line-height: 1.35;
    }
    .dua-symbol {
      color: #c59837;
      font-size: 2.6mm;
    }
    .signatures-row {
      position: absolute;
      bottom: 14mm;
      display: grid;
      text-align: center;
      z-index: 5;
      font-family: "Almarai", serif;
    }
    .sig-block {
      padding-top: 2mm;
    }
    .sig-line {
      border-top: 0.6mm solid ${primaryColor};
      margin-bottom: 2mm;
      width: 100%;
    }
    .sig-title {
      margin: 0;
      font-size: 3.8mm;
      color: ${primaryColor};
      font-weight: 700;
      font-family: "Almarai", serif;
      line-height: 1.45;
      white-space: nowrap;
    }
  `;

  return `<!doctype html>
<html lang="ur" dir="rtl">
<head>
  <meta charset="utf-8"/>
  <title>${escapeHtml(title)} ${recipientName ? "— " + escapeHtml(recipientName) : ""}</title>
  <style>${styles}</style>
</head>
<body>
  <main class="cert-container">
    <!-- Unified Master Vector Islamic Border Frame -->
    ${getMasterBorderSvg(primaryColor)}

    <!-- Watermark Background -->
    ${watermark}

    <!-- Content Area -->
    <div class="content-wrapper">
      <!-- Header with Madrasa Branding & Seal -->
      <header class="header">
        <div class="header-logo-container">${logo}</div>
        <div class="header-center">
          <h1>${escapeHtml(profile?.name || "مدرسہ مظہر العلوم (للبنین والبنات)")}</h1>
          <div class="header-meta-line">
            <span>${escapeHtml(rawAddress || "جاگرام شوخدرہ مٹہ سوات")}</span>
            <span>·</span>
            <span>رابطہ: <strong dir="ltr">${escapeHtml(phone)}</strong></span>
            <span>·</span>
            <span>رجسٹریشن: <strong dir="ltr">${escapeHtml(regNumber)}</strong></span>
          </div>
        </div>
        <div class="header-seal-container">
          <div class="seal-badge">
            <div class="seal-inner">
              <span>سند و تصدیق</span>
              <small>ادارہ ہٰذا</small>
            </div>
          </div>
        </div>
      </header>

      <!-- Title & Subtitle -->
      <div class="title-section">
        <div class="title-banner">
          <div class="banner-border-top"></div>
          <div class="title-content">
            <span class="title-wing right">❖───</span>
            <h2 class="title-text">${escapeHtml(title)}</h2>
            <span class="title-wing left">───❖</span>
          </div>
          <div class="banner-border-bottom"></div>
        </div>
        ${subtitle ? `<p class="subtitle">${escapeHtml(subtitle)}</p>` : ""}
      </div>

      <!-- Recipient Highlight Cartouche -->
      ${
        recipientName
          ? `
      <div class="student-highlight">
        <div class="student-box">
          <span class="student-tag">صاحبِ سند / موصول کنندہ:</span>
          <span class="student-name">${escapeHtml(recipientName)}</span>
          ${
            guardianName
              ? `<span class="guardian-sep">|</span><span class="guardian-text">${escapeHtml(guardianName)}</span>`
              : ""
          }
        </div>
      </div>
      `
          : ""
      }

      <!-- Main Body with Bismillah at top -->
      <div class="cert-body-box">
        <div class="bismillah-wrapper">
          <div class="bismillah-frame">
            <span class="ornament-side">۞</span>
            <p class="bismillah-text">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ</p>
            <span class="ornament-side">۞</span>
          </div>
        </div>
        <p class="cert-body">${formatCustomBodyHtml(body)}</p>
      </div>

      <!-- Authentic Sanad Info Bar -->
      <div class="cert-meta-grid">
        <div class="meta-item">
          <span class="meta-label">رقم الشهادة:</span>
          <strong class="meta-val" dir="ltr">${escapeHtml(serialNumber)}</strong>
        </div>
        <div class="meta-item">
          <span class="meta-label">الدرجات / اعزاز:</span>
          <strong class="meta-val">${escapeHtml(grade || "ممتاز")}</strong>
        </div>
        <div class="meta-item">
          <span class="meta-label">تاريخ الاصدار:</span>
          <strong class="meta-val" dir="ltr">${escapeHtml(effectiveIssueDate)}</strong>
        </div>
        <div class="meta-item">
          <span class="meta-label">الرقم التسجيلي / شناختی:</span>
          <strong class="meta-val" dir="ltr">${escapeHtml(identifier || serialNumber)}</strong>
        </div>
      </div>

      <!-- Security QR Verification Box -->
      <div class="verification-center-wrapper">
        <div class="verification-center-box">
          ${
            qrDataUrl
              ? `<img src="${escapeHtml(qrDataUrl)}" alt="Verification QR Code" class="qr-code-img" />`
              : `<div class="qr-code-img" style="display:grid;place-items:center;font-size:10px">QR</div>`
          }
          <div class="v-divider"></div>
          <div class="verification-text">
            <div class="v-title-row">
              <span class="v-badge">SECURITY QR</span>
              <span class="v-title">تصدیقِ سند و اصلیت</span>
            </div>
            <strong class="v-serial" dir="ltr">${escapeHtml(serialNumber)}</strong>
            <span class="v-scan">آن لائن تصدیق کے لیے کیو آر کوڈ اسکین کریں</span>
          </div>
        </div>
      </div>

      <!-- Dua Invocation -->
      <div class="dua-wrapper">
        <span class="dua-symbol">✦</span>
        <p class="dua-text">${escapeHtml(dua)}</p>
        <span class="dua-symbol">✦</span>
      </div>
    </div>

    <!-- Signatures Row -->
    <div class="signatures-row" style="right: ${sigSideMargin}; left: ${sigSideMargin}; grid-template-columns: repeat(${sigCount}, 1fr); gap: ${sigGap};">
      ${sigList
        .map(
          (sig) => `
        <div class="sig-block">
          <div class="sig-line"></div>
          <p class="sig-title">${escapeHtml(sig)}</p>
        </div>
      `,
        )
        .join("")}
    </div>
  </main>
</body>
</html>`;
}

export function renderStudentTemplateBody(templateText, student, profile) {
  if (!templateText) return "";
  const year = new Date().getFullYear();
  const hijriYear = 1447;
  const principal =
    profile?.principal_name || "حضرت مولانا مفتی لطیف الرحمان";
  const madrasaName = profile?.name || "مدرسة مظهر العلوم للبنين والبنات";
  const location =
    [profile?.address, profile?.city].filter(Boolean).join(" ") ||
    "جاگرام شوخدرہ مٹہ سوات";
  const address =
    student?.current_address || student?.permanent_address || "سوات";
  const studentName = student?.full_name || "—";
  const guardianName = student?.guardian_name || "—";
  const className =
    student?.class_name || student?.academic_class_name || "شعبہ اسناد";
  const regNumber = student?.registration_number || "—";

  return templateText
    .replace(/\{student_name\}|\{طالب_علم\}|\{طالبہ\}/g, studentName)
    .replace(/\{guardian_name\}|\{ولدیت\}|\{سرپرست\}/g, guardianName)
    .replace(/\{address\}|\{پتہ\}/g, address)
    .replace(/\{class_name\}|\{جماعت\}|\{کلاس\}/g, className)
    .replace(/\{registration_number\}|\{رجسٹریشن\}/g, regNumber)
    .replace(/\{year\}|\{سال\}|\{سن\}/g, String(year))
    .replace(/\{hijri_year\}|\{ہجری\}/g, String(hijriYear))
    .replace(/\{madrasa_name\}|\{مدرسہ\}/g, madrasaName)
    .replace(/\{principal_name\}|\{مہتمم\}|\{پرنسپل\}/g, principal)
    .replace(/\{location\}|\{مقام\}/g, location);
}

export async function printTemplateCertificates({
  template,
  students = [],
  profile,
  gender = "male",
}) {
  if (!students || students.length === 0) {
    toast.error("پرنٹ کے لیے کوئی طالب علم موجود نہیں ہے۔");
    return;
  }

  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    toast.error("پرنٹ نہیں ہو سکا", "براہِ کرم براؤزر میں popups کی اجازت دیں۔");
    return;
  }
  printWindow.document.write(
    `<title>اسناد تیار ہو رہی ہیں</title><p style='font-family:sans-serif;padding:24px'>اسناد تیار ہو رہی ہیں (${students.length} اسناد)...</p>`,
  );

  try {
    const origin = window.location.origin;
    const effectiveProfile = profile || (await getMadrasaProfile());
    const primaryColor = /^#[0-9a-f]{6}$/i.test(
      effectiveProfile?.primary_color || "",
    )
      ? effectiveProfile.primary_color
      : "#0f3d2e";

    const logoUrl = effectiveProfile?.logo
      ? escapeHtml(getMediaUrl(effectiveProfile.logo))
      : "";
    const logo = logoUrl
      ? `<img src="${logoUrl}" alt="Logo" class="logo-img" />`
      : `<div class="logo-fallback">❖</div>`;
    const watermark = logoUrl
      ? `<img src="${logoUrl}" alt="" class="watermark" />`
      : `<div class="watermark watermark-symbol">❖</div>`;

    const rawAddress = [effectiveProfile?.address, effectiveProfile?.city]
      .filter(Boolean)
      .join(" · ");
    const regNumber =
      effectiveProfile?.registration_number || "50721/15441-DGRE";
    const phone = effectiveProfile?.phone || "0345 5738298";
    const todayFormatted = new Intl.DateTimeFormat("en-CA").format(new Date());

    const items = [];
    for (let i = 0; i < students.length; i++) {
      const s = students[i];
      const sGender = s.gender || gender || "male";
      const bodyTpl =
        sGender === "female" && template.body_text_female
          ? template.body_text_female
          : template.body_text_male || "";
      const renderedBody = renderStudentTemplateBody(
        bodyTpl,
        s,
        effectiveProfile,
      );

      let serialNumber = `${effectiveProfile.slug?.toUpperCase() || "MAN"}-${(template.code || "CRT").toUpperCase()}-${new Date().getFullYear()}-${String(i + 1).padStart(6, "0")}`;
      let publicId = "";

      try {
        const certRecord = await getOrCreateIssuedStudentCertificate({
          student: s,
          certificateType: template.code || "custom",
          title: template.title,
          body: renderedBody,
          gender: sGender,
        });
        if (certRecord?.serial_number) {
          serialNumber = certRecord.serial_number;
          publicId = certRecord.public_id;
        }
      } catch (e) {
        // Fallback
      }

      const verificationUrl = publicId
        ? `${origin}/verify/certificate/${publicId}`
        : `${origin}/dashboard/certificate-verification?search=${encodeURIComponent(serialNumber)}`;

      const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
        width: 320,
        margin: 1,
        errorCorrectionLevel: "M",
        color: { dark: "#000000", light: "#ffffff" },
      });

      items.push({
        student: s,
        gender: sGender,
        body: renderedBody,
        serialNumber,
        qrDataUrl,
      });
    }

    const sigList =
      Array.isArray(template.signatures) && template.signatures.length > 0
        ? template.signatures
        : ["ختم ادارہ", "توقیع الاستاذ", "توقیع المدير"];
    const sigCount = sigList.length;
    const sigGap = sigCount === 2 ? "40mm" : sigCount === 4 ? "14mm" : "22mm";
    const sigSideMargin = sigCount === 2 ? "32mm" : "20mm";

    const books = Array.isArray(template.curriculum_books)
      ? template.curriculum_books
      : [];

    const styles = `
      @font-face {
        font-family: "Almarai";
        src: url("${origin}/fonts/Almarai-Regular.ttf") format("truetype");
        font-weight: 400;
        font-style: normal;
        font-display: swap;
      }
      @font-face {
        font-family: "Almarai";
        src: url("${origin}/fonts/Almarai-ExtraBold.ttf") format("truetype");
        font-weight: 700 800 900;
        font-style: normal;
        font-display: swap;
      }
      @font-face {
        font-family: "Almarai-ExtraBold";
        src: url("${origin}/fonts/Almarai-ExtraBold.ttf") format("truetype");
        font-weight: 400 700 800 900;
        font-style: normal;
        font-display: swap;
      }
      ${getPrintThemeCss(effectiveProfile)}
      @page {
        size: A4 landscape;
        margin: 4mm;
      }
      * {
        box-sizing: border-box;
      }
      body {
        margin: 0;
        background: transparent;
        color: ${primaryColor};
        font-family: "Almarai", serif;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
      .cert-container {
        position: relative;
        width: 287mm;
        min-height: 200mm;
        margin: 0 auto;
        background: transparent;
        padding: 12mm 18mm 12mm;
        text-align: center;
        overflow: hidden;
        font-family: "Almarai", serif;
        box-sizing: border-box;
        page-break-after: always;
        break-after: page;
      }
      .cert-container:last-child {
        page-break-after: auto;
        break-after: auto;
      }
      .cert-border-svg {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 2;
      }
      .watermark {
        position: absolute;
        z-index: 1;
        top: 52%;
        left: 50%;
        width: 125mm;
        height: 125mm;
        transform: translate(-50%, -50%);
        object-fit: contain;
        opacity: 0.14;
        filter: saturate(1.15) contrast(1.05);
        pointer-events: none;
      }
      .watermark-symbol {
        display: grid;
        place-items: center;
        color: ${primaryColor};
        font-size: 85mm;
        opacity: 0.12;
        font-family: "Almarai", serif;
      }
      .content-wrapper {
        position: relative;
        z-index: 3;
        font-family: "Almarai", serif;
      }
      .header {
        display: grid;
        grid-template-columns: 22mm 1fr 22mm;
        align-items: center;
        margin-top: 1mm;
        border-bottom: 0.35mm double #c59837;
        padding-bottom: 1.5mm;
      }
      .header-logo-container {
        display: flex;
        justify-content: flex-start;
      }
      .logo-img, .logo-fallback {
        display: grid;
        width: 20mm;
        height: 20mm;
        place-items: center;
        border: 0.45mm solid #c59837;
        border-radius: 50%;
        object-fit: contain;
        background: #ffffff;
        color: ${primaryColor};
        font-size: 9mm;
        box-shadow: 0 0 0 1mm rgba(197, 152, 55, 0.12);
      }
      .header-center h1 {
        margin: 0;
        font-size: 7.2mm;
        color: ${primaryColor};
        font-weight: 700;
        line-height: 1.35;
        font-family: "Almarai", serif;
        letter-spacing: 0.2px;
      }
      .header-meta-line {
        margin-top: 0.8mm;
        font-size: 2.7mm;
        color: #4b5563;
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 3.5mm;
        font-family: "Almarai", serif;
      }
      .header-seal-container {
        display: flex;
        justify-content: flex-end;
      }
      .seal-badge {
        width: 20mm;
        height: 20mm;
        border: 0.45mm solid ${primaryColor};
        border-radius: 50%;
        display: grid;
        place-items: center;
        padding: 1.1mm;
        background: transparent;
        box-shadow: 0 0 0 1mm rgba(197, 152, 55, 0.12);
      }
      .seal-inner {
        width: 100%;
        height: 100%;
        border: 0.3mm dashed #c59837;
        border-radius: 50%;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        color: ${primaryColor};
        font-size: 2.3mm;
        font-weight: 700;
        line-height: 1.3;
        font-family: "Almarai", serif;
      }
      .seal-inner small {
        font-size: 1.8mm;
        color: #c59837;
      }
      .title-section {
        margin: 2mm auto 1.5mm;
      }
      .title-banner {
        display: inline-block;
        padding: 0.4mm 12mm;
        position: relative;
      }
      .banner-border-top, .banner-border-bottom {
        height: 0.4mm;
        background: linear-gradient(90deg, transparent, #c59837 20%, ${primaryColor} 50%, #c59837 80%, transparent);
      }
      .title-content {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 3mm;
        padding: 0.6mm 0;
      }
      .title-text {
        margin: 0;
        font-size: 8.2mm;
        font-weight: 700;
        color: #b91c1c;
        letter-spacing: 0.3px;
        font-family: "Almarai", serif;
        line-height: 1.3;
      }
      .title-wing {
        color: #c59837;
        font-size: 3.2mm;
      }
      .subtitle {
        margin: 0.8mm 0 0;
        color: #8b6a2c;
        font-size: 3.5mm;
        font-weight: 700;
        font-family: "Almarai", serif;
      }
      .student-highlight {
        margin: 1.5mm auto 1.2mm;
      }
      .student-box {
        display: inline-flex;
        align-items: center;
        gap: 3.5mm;
        border-bottom: 0.35mm double #c59837;
        background: transparent;
        padding: 0.5mm 8mm;
        font-family: "Almarai", serif;
      }
      .student-tag {
        color: #8b6a2c;
        font-size: 3.5mm;
        font-weight: 700;
        font-family: "Almarai", serif;
      }
      .student-name {
        color: #b91c1c;
        font-size: 5.6mm;
        font-weight: 800;
        font-family: "Almarai-ExtraBold", "Almarai", serif;
        line-height: 1.35;
      }
      .guardian-sep {
        color: #c59837;
        font-size: 3.5mm;
      }
      .guardian-text {
        color: #174c3c;
        font-size: 3.5mm;
        font-family: "Almarai", serif;
      }
      .cert-body-box {
        max-width: 236mm;
        margin: 1.5mm auto 1.8mm;
        font-family: "Almarai", serif;
      }
      .bismillah-wrapper {
        margin: 1.2mm auto 1.2mm;
        display: flex;
        justify-content: center;
      }
      .bismillah-frame {
        display: inline-flex;
        align-items: center;
        gap: 2.5mm;
        padding: 0.3mm 8mm;
        border-bottom: 0.35mm double #c59837;
      }
      .bismillah-text {
        margin: 0;
        color: ${primaryColor};
        font-size: 5.2mm;
        font-weight: 700;
        letter-spacing: 0.5px;
        font-family: "Almarai", serif;
        line-height: 1.45;
      }
      .ornament-side {
        color: #c59837;
        font-size: 3.2mm;
      }
      .cert-body {
        margin: 0;
        font-size: 4.1mm;
        line-height: 2.15;
        color: #1a3328;
        text-align: justify;
        text-align-last: center;
        font-family: "Almarai", serif;
      }
      .cert-body b, .cert-body strong {
        font-family: "Almarai-ExtraBold", "Almarai", serif;
        font-weight: 800;
        color: #b91c1c;
        padding: 0 0.6mm;
      }
      .curriculum-block {
        margin: 2mm auto 1.5mm;
        max-width: 224mm;
        text-align: center;
      }
      .curriculum-heading {
        margin: 0 0 1.2mm;
        font-size: 3.3mm;
        color: ${primaryColor};
        font-weight: 700;
        font-family: "Almarai", serif;
      }
      .curriculum-row {
        display: flex;
        justify-content: center;
        align-items: center;
        gap: 12mm;
      }
      .curriculum-book-title {
        color: #991b1b;
        font-size: 4.8mm;
        font-weight: 700;
        font-family: "Almarai", serif;
        letter-spacing: 0.3px;
      }
      .cert-meta-grid {
        display: flex;
        justify-content: space-around;
        align-items: center;
        max-width: 224mm;
        margin: 2mm auto 1.8mm;
        padding: 1.4mm 4mm;
        border-top: 0.35mm dotted #c59837;
        border-bottom: 0.35mm dotted #c59837;
        font-family: "Almarai", serif;
      }
      .meta-item {
        border: none;
        background: transparent;
        padding: 0 2mm;
        display: flex;
        align-items: baseline;
        gap: 1.8mm;
        font-family: "Almarai", serif;
      }
      .meta-label {
        font-size: 3.3mm;
        color: ${primaryColor};
        font-weight: 700;
        font-family: "Almarai", serif;
      }
      .meta-val {
        font-size: 3.6mm;
        color: ${primaryColor};
        font-weight: 800;
        font-family: "Almarai-ExtraBold", "Almarai", serif;
        border-bottom: 0.25mm dashed #c59837;
        padding: 0 1.5mm 0.3mm;
      }
      .verification-center-wrapper {
        margin: 2mm auto 1.6mm;
        display: flex;
        justify-content: center;
        position: relative;
        z-index: 4;
      }
      .verification-center-box {
        display: inline-flex;
        align-items: center;
        gap: 3.5mm;
        border: 0.35mm dotted #c59837;
        background: transparent;
        padding: 1.2mm 4.5mm 1.2mm 3.5mm;
        border-radius: 1.5mm;
        direction: ltr;
        text-align: left;
        box-shadow: 0 0.5mm 1.5mm rgba(0, 0, 0, 0.03);
      }
      .qr-code-img {
        width: 17mm;
        height: 17mm;
        display: block;
        border: 0.3mm solid #c59837;
        padding: 0.4mm;
        background: #ffffff;
        border-radius: 1mm;
      }
      .v-divider {
        width: 0.35mm;
        height: 15mm;
        background: linear-gradient(180deg, transparent, #c59837 20%, #c59837 80%, transparent);
      }
      .verification-text {
        display: flex;
        flex-direction: column;
        gap: 0.4mm;
      }
      .v-title-row {
        display: flex;
        align-items: center;
        gap: 2mm;
      }
      .v-badge {
        font-size: 1.8mm;
        font-weight: 800;
        letter-spacing: 0.4px;
        color: ${primaryColor};
        background: #f1ebd8;
        border: 0.2mm solid #c59837;
        padding: 0.3mm 1.4mm;
        border-radius: 0.6mm;
      }
      .v-title {
        font-size: 2.3mm;
        color: #8b6a2c;
        font-weight: 700;
        direction: rtl;
        font-family: "Almarai", serif;
      }
      .v-serial {
        font-family: monospace;
        font-size: 2.9mm;
        color: ${primaryColor};
        font-weight: 800;
        letter-spacing: 0.3px;
      }
      .v-scan {
        font-size: 1.8mm;
        color: #666;
        direction: rtl;
        text-align: right;
        font-family: "Almarai", serif;
      }
      .dua-wrapper {
        margin: 1.6mm auto 0;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 3mm;
        position: relative;
        z-index: 4;
      }
      .dua-text {
        margin: 0;
        color: #8b6a2c;
        font-size: 3.5mm;
        font-weight: 700;
        font-family: "Almarai", serif;
        line-height: 1.35;
      }
      .dua-symbol {
        color: #c59837;
        font-size: 2.6mm;
      }
      .signatures-row {
        position: absolute;
        bottom: 14mm;
        display: grid;
        text-align: center;
        z-index: 5;
        font-family: "Almarai", serif;
      }
      .sig-block {
        padding-top: 2mm;
      }
      .sig-line {
        border-top: 0.6mm solid ${primaryColor};
        margin-bottom: 2mm;
        width: 100%;
      }
      .sig-title {
        margin: 0;
        font-size: 3.8mm;
        color: ${primaryColor};
        font-weight: 700;
        font-family: "Almarai", serif;
        line-height: 1.45;
        white-space: nowrap;
      }
    `;

    const pagesHtml = items
      .map((item) => {
        const s = item.student;
        const sGender = item.gender;
        const guardianRel = sGender === "female" ? "بنت" : "ولد";
        const studentLabel = sGender === "female" ? "طالبہ" : "طالب علم";

        return `
    <main class="cert-container">
      ${getMasterBorderSvg(primaryColor)}
      ${watermark}
      <div class="content-wrapper">
        <header class="header">
          <div class="header-logo-container">${logo}</div>
          <div class="header-center">
            <h1>${escapeHtml(effectiveProfile?.name || "مدرسہ مظہر العلوم (للبنین والبنات)")}</h1>
            <div class="header-meta-line">
              <span>${escapeHtml(rawAddress || "جاگرام شوخدرہ مٹہ سوات")}</span>
              <span>·</span>
              <span>رابطہ: <strong dir="ltr">${escapeHtml(phone)}</strong></span>
              <span>·</span>
              <span>رجسٹریشن: <strong dir="ltr">${escapeHtml(regNumber)}</strong></span>
            </div>
          </div>
          <div class="header-seal-container">
            <div class="seal-badge">
              <div class="seal-inner">
                <span>سند و تصدیق</span>
                <small>ادارہ ہٰذا</small>
              </div>
            </div>
          </div>
        </header>

        <div class="title-section">
          <div class="title-banner">
            <div class="banner-border-top"></div>
            <div class="title-content">
              <span class="title-wing right">❖───</span>
              <h2 class="title-text">${escapeHtml(template.arabic_title || template.title)}</h2>
              <span class="title-wing left">───❖</span>
            </div>
            <div class="banner-border-bottom"></div>
          </div>
          ${template.subtitle ? `<p class="subtitle">${escapeHtml(template.subtitle)}</p>` : ""}
        </div>

        <div class="student-highlight">
          <div class="student-box">
            <span class="student-tag">${studentLabel}:</span>
            <span class="student-name">${escapeHtml(s.full_name)}</span>
            <span class="guardian-sep">|</span>
            <span class="guardian-text">${guardianRel}: <b>${escapeHtml(s.guardian_name || "—")}</b></span>
          </div>
        </div>

        <div class="cert-body-box">
          <div class="bismillah-wrapper">
            <div class="bismillah-frame">
              <span class="ornament-side">۞</span>
              <p class="bismillah-text">بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ</p>
              <span class="ornament-side">۞</span>
            </div>
          </div>
          <p class="cert-body">${formatCustomBodyHtml(item.body)}</p>
        </div>

        ${
          books.length > 0
            ? `
        <div class="curriculum-block">
          <p class="curriculum-heading">الكتب الدرسية المقررة -</p>
          <div class="curriculum-row">
            ${books.map((b) => `<span class="curriculum-book-title">${escapeHtml(b)}</span>`).join("")}
          </div>
        </div>
        `
            : ""
        }

        <div class="cert-meta-grid">
          <div class="meta-item">
            <span class="meta-label">رقم الشهادة:</span>
            <strong class="meta-val" dir="ltr">${escapeHtml(item.serialNumber)}</strong>
          </div>
          <div class="meta-item">
            <span class="meta-label">الدرجات / اعزاز:</span>
            <strong class="meta-val">${escapeHtml(template.grade || "ممتاز")}</strong>
          </div>
          <div class="meta-item">
            <span class="meta-label">تاريخ الاصدار:</span>
            <strong class="meta-val" dir="ltr">${escapeHtml(todayFormatted)}</strong>
          </div>
          <div class="meta-item">
            <span class="meta-label">الرقم التسجيلي:</span>
            <strong class="meta-val" dir="ltr">${escapeHtml(s.registration_number || item.serialNumber)}</strong>
          </div>
        </div>

        <div class="verification-center-wrapper">
          <div class="verification-center-box">
            <img src="${escapeHtml(item.qrDataUrl)}" alt="Verification QR Code" class="qr-code-img" />
            <div class="v-divider"></div>
            <div class="verification-text">
              <div class="v-title-row">
                <span class="v-badge">SECURITY QR</span>
                <span class="v-title">تصدیقِ سند و اصلیت</span>
              </div>
              <strong class="v-serial" dir="ltr">${escapeHtml(item.serialNumber)}</strong>
              <span class="v-scan">آن لائن تصدیق کے لیے کیو آر کوڈ اسکین کریں</span>
            </div>
          </div>
        </div>

        <div class="dua-wrapper">
          <span class="dua-symbol">✦</span>
          <p class="dua-text">${escapeHtml(template.dua || "بارک اللّٰہ فیہ وفی علمہٖ وعملہٖ فی الدارین")}</p>
          <span class="dua-symbol">✦</span>
        </div>
      </div>

      <div class="signatures-row" style="right: ${sigSideMargin}; left: ${sigSideMargin}; grid-template-columns: repeat(${sigCount}, 1fr); gap: ${sigGap};">
        ${sigList
          .map(
            (sig) => `
          <div class="sig-block">
            <div class="sig-line"></div>
            <p class="sig-title">${escapeHtml(sig)}</p>
          </div>
        `,
          )
          .join("")}
      </div>
    </main>
        `;
      })
      .join("\n");

    const fullHtml = `<!doctype html>
<html lang="ur" dir="rtl">
<head>
  <meta charset="utf-8"/>
  <title>${escapeHtml(template.title)} (${items.length} اسناد)</title>
  <style>${styles}</style>
</head>
<body>
  ${pagesHtml}
</body>
</html>`;

    printWindow.document.open();
    printWindow.document.write(fullHtml);
    printWindow.document.close();
    printWindow.focus();

    if (printWindow.document.fonts && printWindow.document.fonts.ready) {
      printWindow.document.fonts.ready
        .then(() => {
          window.setTimeout(() => printWindow.print(), 400);
        })
        .catch(() => {
          window.setTimeout(() => printWindow.print(), 700);
        });
    } else {
      window.setTimeout(() => printWindow.print(), 700);
    }
  } catch (err) {
    printWindow.close();
    toast.error("اسناد پرنٹ نہیں ہو سکیں", getApiErrorMessage(err));
  }
}

export async function printDirectCertificateDocument({
  title = "شَهَادَةُ تَقْدِيرٍ",
  subtitle = "",
  recipientName = "",
  guardianName = "",
  body = "",
  grade = "ممتاز",
  issueDate = "",
  identifier = "",
  serialNumber = "MAN-2026-000001",
  publicId = "",
  signatures = ["ختم ادارہ", "توقیع الاستاذ", "توقیع المدير"],
  dua = "بارک اللّٰہ فیہ وفی علمہٖ وعملہٖ فی الدارین",
}) {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    toast.error(
      "سند پرنٹ نہیں ہو سکی",
      "براہِ کرم browser میں popups کی اجازت دیں۔",
    );
    return;
  }
  printWindow.document.write(
    "<title>سند تیار ہو رہی ہے</title><p style='font-family:sans-serif;padding:24px'>سند تیار ہو رہی ہے...</p>",
  );

  try {
    const profile = await getMadrasaProfile();
    const origin = window.location.origin;
    const verificationUrl = publicId
      ? `${origin}/verify/certificate/${publicId}`
      : `${origin}/dashboard/certificate-verification?search=${encodeURIComponent(serialNumber || "MAN")}`;

    const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
      width: 360,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#000000", light: "#ffffff" },
    });

    const html = customCertificateHtml({
      title,
      subtitle,
      recipientName,
      guardianName,
      body,
      grade,
      issueDate,
      identifier: identifier || serialNumber,
      serialNumber: serialNumber || "MAN-2026-000001",
      qrDataUrl,
      profile,
      origin,
      signatures,
      dua,
    });

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();

    if (printWindow.document.fonts && printWindow.document.fonts.ready) {
      printWindow.document.fonts.ready
        .then(() => {
          window.setTimeout(() => printWindow.print(), 350);
        })
        .catch(() => {
          window.setTimeout(() => printWindow.print(), 600);
        });
    } else {
      window.setTimeout(() => printWindow.print(), 600);
    }
  } catch (err) {
    printWindow.close();
    toast.error(
      "سند پرنٹ نہیں ہو سکی",
      getApiErrorMessage(err, "عمل مکمل نہیں ہو سکا۔"),
    );
  }
}

export function PrintCustomCertificateButton({
  title = "شَهَادَةُ تَقْدِيرٍ",
  subtitle = "",
  recipientName = "",
  guardianName = "",
  body = "",
  grade = "ممتاز",
  issueDate = "",
  identifier = "",
  signatures = ["ختم ادارہ", "توقیع الاستاذ", "توقیع المدير"],
  dua = "بارک اللّٰہ فیہ وفی علمہٖ وعملہٖ فی الدارین",
  disabled = false,
  className = "",
}) {
  const [isPrinting, setIsPrinting] = useState(false);

  async function handlePrint() {
    if (!recipientName && !body) {
      toast.error("سند کے لیے موصول کنندہ کا نام یا متن درج کریں");
      return;
    }
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error(
        "سند پرنٹ نہیں ہو سکی",
        "براہِ کرم browser میں popups کی اجازت دیں۔",
      );
      return;
    }
    setIsPrinting(true);
    printWindow.document.write(
      "<title>سند تیار ہو رہی ہے</title><p style='font-family:sans-serif;padding:24px'>سند تیار ہو رہی ہے...</p>",
    );

    try {
      const profile = await getMadrasaProfile();
      let serialNumber = `MAN-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      let publicId = "";

      try {
        const certRecord = await createAndIssueCustomCertificate({
          title: title || "شَهَادَةُ تَقْدِيرٍ",
          subtitle,
          recipientName: recipientName || "صاحبِ سند",
          guardianName,
          recipientIdentifier: identifier || serialNumber,
          body: body || "",
          grade: grade || "ممتاز",
          issueDate:
            issueDate || new Intl.DateTimeFormat("en-CA").format(new Date()),
        });
        if (certRecord?.serial_number) {
          serialNumber = certRecord.serial_number;
          publicId = certRecord.public_id;
        }
      } catch (recordErr) {
        console.warn(
          "Could not save custom certificate record to backend, proceeding with print:",
          recordErr,
        );
      }

      const origin = window.location.origin;
      const verificationUrl = publicId
        ? `${origin}/verify/certificate/${publicId}`
        : `${origin}/dashboard/certificate-verification?search=${encodeURIComponent(serialNumber)}`;

      const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
        width: 360,
        margin: 1,
        errorCorrectionLevel: "M",
        color: { dark: "#000000", light: "#ffffff" },
      });

      const html = customCertificateHtml({
        title,
        subtitle,
        recipientName,
        guardianName,
        body,
        grade,
        issueDate,
        identifier: identifier || serialNumber,
        serialNumber,
        qrDataUrl,
        profile,
        origin,
        signatures,
        dua,
      });

      printWindow.document.open();
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.focus();

      if (printWindow.document.fonts && printWindow.document.fonts.ready) {
        printWindow.document.fonts.ready
          .then(() => {
            window.setTimeout(() => printWindow.print(), 350);
          })
          .catch(() => {
            window.setTimeout(() => printWindow.print(), 600);
          });
      } else {
        window.setTimeout(() => printWindow.print(), 600);
      }
    } catch (err) {
      printWindow.close();
      toast.error(
        "سند پرنٹ نہیں ہو سکی",
        getApiErrorMessage(err, "عمل مکمل نہیں ہو سکا۔"),
      );
    } finally {
      setIsPrinting(false);
    }
  }

  return (
    <Button
      type="button"
      onClick={handlePrint}
      disabled={disabled || isPrinting}
      className={`gap-2 font-medium ${className}`}
    >
      <Award className="size-4" />
      <Printer className="size-4" />
      {isPrinting ? "سند تیار ہو رہی ہے..." : "سند پرنٹ کریں (A4 Landscape)"}
    </Button>
  );
}
