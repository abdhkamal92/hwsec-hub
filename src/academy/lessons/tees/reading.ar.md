الـ trusted execution environment بيخلي جزء سري يشتغل على processor بيشغّل كمان software مش موثوق. هنا هنقارن التصميمات بسؤال واحد: إيه اللي جوه الـ trusted computing base، وإيه اللي بره الوعد؟

## تلات تصميمات
| التصميم | وحدة العزل | لازم تثق في إيه |
| Arm TrustZone | secure world واحد للـ chip كله | كل الكود في الـ secure world، ومعاه الـ hardware |
| Intel SGX | الـ enclave، جزء من process | الـ processor والـ enclave بتاعك |
| AMD SEV-SNP, Intel TDX, Arm CCA | virtual machine كاملة | الـ processor والـ firmware بتاعه، ونظامك الـ guest كله |

الاتجاه ماشي من الصغير للكبير. الـ enclave الصغير فيه كود قليل تثق فيه، بس البرامج لازم تتقسم. والـ confidential virtual machine بتشغّل software موجود من غير تغيير، ومعاه operating system كامل بيدخل في الـ trusted base.

## الـ hardware بيفصل إزاي
في TrustZone، كل bus access شايل bit اسمه NS، بيقول هو secure ولا لأ. الـ memory controllers والـ peripherals بيراجعوه. DMA controller مش بينقل الـ bit صح، أو peripheral ناسي يراجع، بيفتح العالم كله. ده سؤال RTL زي أسئلة درس 9.1.

الـ SGX محتفظ بجدول بيقول كل page تبع أنهي enclave. الـ operating system لسه بيدير الـ pages، بس الـ hardware بيراجع كل mapping.

## الـ operating system لسه يقدر يعمل إيه
هو متحكم في الـ scheduling والـ page tables والـ interrupts. وده بيخليه مهاجم أقوى بكتير من جار عادي:

- **الـ Page faults كـ side channel.** شيل صلاحية الوصول من page، وكل وصول هيبلّغ عن نفسه. المهاجم بيشوف تسلسل الـ 4 KB pages بتاعت الـ enclave من غير noise.
- **الـ Single stepping.** بـ timer، الـ enclave بيتقاطع بعد كل instruction. وقياسات الـ timing بتبقى دقيقة جدًا.
- **الـ Denial of service.** الـ operating system يقدر دايمًا يرفض يشغّله. مفيش TEE بيوعد بالـ availability.
- **الـ Rollback للـ data المتخزنة.** الـ enclave بيشفّر الملف بتاعه، والنظام بيديله version أقدم. محتاج monotonic counter.

يبقى الكود في الـ enclaves لازم يبقى constant-time بمعنى متشدد: مفيش branch ولا address ولا *page* معتمد على الـ secret.

## الـ Interfaces
الـ data اللي جاية من بره دي input من عدو. لو اتبعتلك pointer، راجع إنه بيشاور *بره* الـ enclave، وانسخ المحتوى جوه، وبعدها راجع النسخة. لو راجعت الأول ونسخت بعدها، المحتوى ممكن يتغير في النص.

## الحد الـ physical
الـ memory encryption في تصميمات الـ servers الكبيرة مفيهاش حماية ضد الـ replay. في 2025، board بين الـ processor والـ memory، بأقل من ألف دولار، استُخدمت عشان تطلّع attestation keys على كذا platform. بـ key زي ده، المهاجم يقدر يعمل evidence سليم لماكينة مش محمية خالص. والمصنّعين بيعتبروا النوع ده من الوصول بره الـ model بتاعهم.

> اقرا كل TEE كأنه عقد. بيسمّي هو بيحميك من مين. ومش بيذكر الـ availability، ولا الـ side channels في الكود بتاعك، ولا الشخص اللي واقف عند الـ memory slot.

## Exercise
الـ enclave بيدوّر في قايمة مترتبة فيها 1,024 رقم عميل، 16 في كل page، بـ binary search.

1. القايمة واخدة كام page، والبحث بياخد كام خطوة؟
2. الـ operating system بيعرف إيه من الـ page faults؟
3. اقترح تصليح وقول تمنه.

## Solution
1. 64 page وحوالي 10 خطوات.
2. أول ست خطوات بيختاروا واحدة من الـ 64 page. النظام بيشوف الـ page الأخيرة، يعني مجموعة الـ 16 عميل: 6 من الـ 10 bits.
3. اقرا *كل* الـ pages بترتيب ثابت، واختار المطابق بـ mask. ده بيكلف 1,024 مقارنة بدل 10، بس لسه microseconds. وللجداول الكبيرة فيه oblivious RAM، تكلفته بتكبر تقريبًا مع لوغاريتم الحجم، بثابت كبير.
