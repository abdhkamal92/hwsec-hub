الصفحة دي بتفترض إنك فاهم digital hardware بس مش operating systems. بتشرح الـ operating system بيعمل إيه، وبيفصل البرامج عن بعض إزاي، والحيطان دي ممكن تتكسر فين. مش محتاج درس 1.1.

## نبدأ من الصفر
اقرا الجزء ده الأول لو "operating system" مجرد اسم بالنسبة لك. مفيش فيه أي هجوم.

**هو إيه.** الـ operating system (Linux, Windows, Android, macOS, iOS) هو الـ software اللي بيبدأ الأول، وبعدها بيدير الجهاز لكل الـ software التاني.

**موجود ليه.** تخيل board من غير operating system. البرنامج الوحيد بتاعك لازم يشغّل الـ disk والشاشة والـ network card بنفسه. ضيف برنامج تاني وهتظهر أسئلة جديدة: مين ياخد الـ processor، ومين يكتب في أنهي حتة من الـ memory، وإيه اللي يحصل لما واحد فيهم يقع. الـ operating system بيجاوبهم مرة واحدة للكل. لو كتبت قبل كده bare-metal firmware بـ main loop واحدة، يبقى إنت عشت في العالم اللي من غيره.

**تشبيه من الحياة.** فكر في فندق. الضيوف (البرامج) ما بينزلوش غرفة الغلايات بنفسهم؛ بيطلبوا من الاستقبال (الـ kernel)، وهو بيراجع هم مين ويعملها بدالهم. التشبيه بيقع في حتتين. الاستقبال ضغطه بالذوق، لكن هنا الـ processor نفسه بيرفض الـ instruction الممنوعة. وضيوف الفندق بيشوفوا بعض في اللوبي، لكن الـ process في الوضع الطبيعي ما تقدرش حتى تشاور على memory بتاعت process تانية.

**بيشتغل إزاي في العادي، خطوة بخطوة.**
1. بتدوس على زرار التشغيل. الـ processor بيبدأ من عنوان ثابت وينفذ **firmware** متخزن على الـ board (على الـ PC اسمه UEFI).
2. الـ firmware بيشغّل **boot loader**، وده بينسخ الـ **kernel** من الـ disk للـ memory.
3. الـ kernel بيجهّز حماية الـ memory والـ drivers، وبعدها بيشغّل أول **process**.
4. الـ process دي بتشغّل الـ services والشاشة اللي بتعمل منها login.
5. بتفتح برنامج. النظام بينسخه من الـ disk للـ memory ويعمل process ليها رقم وصاحب.
6. فيه processes كتير في نفس الوقت. الـ core بيشغّل واحدة بس في اللحظة؛ hardware **timer** بيقاطع، والـ kernel بيحفظ الـ process كانت واقفة فين ويختار اللي بعدها. ده بيحصل كتير جدًا لدرجة إنهم بيبانوا شغالين مع بعض.
7. لما process تحتاج file أو الـ network، بتطلب من الـ kernel.

**الأجزاء الأساسية وبيتعاملوا إزاي.** البرنامج بيطلب من الـ kernel عن طريق system call. الـ kernel بيراجع الطلب، وبعدها بيستخدم الـ file system عشان يلاقي الـ data، و driver عشان يكلم الجهاز. والـ processor والـ memory management unit بتاعته هم اللي بيفرضوا إن البرنامج ما يقدرش يفوّت الطريق ده.

| الكلمة | معناها |
| Hardware | الأجزاء المادية: processor و memory وأجهزة |
| CPU, core | الـ processor؛ والـ core وحدة واحدة بتنفذ instructions |
| RAM | memory الشغل: سريعة، وبتفضى لما الكهربا تتقطع |
| Disk | تخزين بيحفظ الـ data من غير كهربا |
| Firmware | software متخزن جوه الـ hardware وبيشتغل الأول |
| UEFI | اختصار Unified Extensible Firmware Interface، الـ firmware standard بتاع الـ PCs الحالية |
| Boot loader | البرنامج الصغير اللي بيحمّل الـ kernel |
| Kernel | قلب الـ operating system، ومسيطر على الـ hardware بالكامل |
| Program / process | file فيه instructions / نفس الـ file وهو شغال |
| PID | اختصار process identifier، رقم الـ process |
| Driver | كود بيشغّل نوع واحد من الأجهزة |
| System call | طلب من البرنامج للـ kernel |
| User mode / kernel mode | حالة الـ processor المقيدة / غير المقيدة |
| MMU | اختصار memory management unit، بتترجم العناوين اللي البرنامج بيستخدمها |
| MPU | اختصار memory protection unit، حارس أبسط من غير ترجمة |
| Page, page table | block ثابت الحجم من الـ memory، والـ table اللي بيقول هو فين |
| RTOS | اختصار real-time operating system، نظام صغير للـ embedded devices |
| ASLR | اختصار address space layout randomisation: الحاجات بتتحمّل في عناوين بتتغير |

## هو إيه وموجود ليه
الكمبيوتر فيه مجموعة واحدة من الـ processors والـ memory والأجهزة، وبرامج كتير عايزاهم. الـ **operating system** بيوزعهم. وقلبه، الـ **kernel**، هو الـ software الوحيد المسموح له يتحكم في الـ hardware مباشرة. ليه شغلانتين: يسهّل البرمجة، ويمنع برنامج إنه يأذي برنامج تاني. والـ security واقفة على التانية.

## الأجزاء الأساسية
| الجزء | بيعمل إيه | دوره في الـ security |
| CPU privilege modes | الـ user mode مقيد، والـ kernel mode لأ | الـ hardware بيرفض الـ privileged instructions في الـ user mode |
| Process | برنامج شغال ليه memory خاصة وصاحب | حقوق صاحبه بتحدد يقدر يفتح إيه |
| Virtual memory and MMU | بتترجم كل عنوان عن طريق الـ page tables | الـ process ما تقدرش تسمّي memory حد تاني |
| System call | المدخل المحدد للـ kernel | أهم trust boundary جوه الجهاز |
| Driver | كود بيشغّل جهاز | غالبًا شغال بكل حقوق الـ kernel |

على ARM الـ modes اسمها exception levels: الـ applications في EL0، والـ kernel في EL1، والـ hypervisor في EL2، والـ secure monitor في EL3.

## الـ file بيتقري إزاي
1. البرنامج بينادي `read`. ما يقدرش يلمس الـ disk بنفسه.
2. الـ system call بتنقل الـ CPU لـ kernel mode عند نقطة دخول ثابتة.
3. الـ kernel بيراجع الـ arguments، وهل صاحب الـ process ده مسموح له يقرا الـ file ده.
4. الـ driver بيكلم الـ disk. والـ data بتتنسخ لـ memory بتاعت البرنامج.
5. الـ CPU بيرجع لـ user mode.

خطوة 3 هي المكان اللي ثغرات kernel كتير عايشة فيه: argument البرنامج هو اللي اختاره، والـ kernel وثق فيه زيادة.

## الـ Attack surfaces
- **Kernel and driver bugs** بيتوصلها من الـ system calls. النجاح معناه kernel mode، ومن هناك كل الحيطان التانية ممكن تتشال والاختراق يستخبى.
- **أخطاء في الصلاحيات**، زي service شغالة كـ root من غير ما تحتاج.
- **سلوك الـ hardware.** الـ Meltdown (2018) خلى برامج الـ user تقرا memory الـ kernel على processors كتير: شغل بدأ قبل ما مراجعة الصلاحية تخلص ساب أثر في الـ cache. الـ operating systems ردت بإنها شالت أغلب الـ kernel من الـ page tables بتاعت الـ user، بتمن شوية سرعة.

## الدفاعات وحدودها
| الدفاع | بيوقف إيه | ما بيوقفش إيه |
| Non-executable data pages | تشغيل bytes محقونة | إعادة استخدام كود موجود أصلًا |
| ASLR | تخمين العناوين | مهاجم يقدر يسرّب عنوان الأول |
| Least privilege | برنامج صغير يعمل ضرر كبير | سرقة اللي المستخدم ده أصلًا يقدر يقراه |
| Signed drivers | كود مجهول في الـ kernel | driver موقّع بس فيه ثغرة |

## في شغلك إنت
microcontrollers كتير ما فيهاش MMU. وبعضها فيه memory protection unit تقدر تعمل سور حوالين مناطق، و firmware كتير ما بيستخدمهاش. على جهاز زي ده، overflow واحد في network parser ممكن يوصل لمخزن الـ keys. وده السبب إننا نحط الـ keys في hardware block الـ software يقدر يستخدمه بس ما يقدرش يقراه.

## Exercise
على الكمبيوتر بتاعك:

1. اعمل list للـ processes الشغالة وأصحابها (`ps aux` على Linux، أو تبويب Details في Task Manager على Windows). أنهي فيهم شغال كـ administrator أو root؟
2. address space طوله 32-bit بيستخدم pages حجمها 4 KiB. فيه كام page؟
3. شغّلت script نزّلته كمستخدم عادي. قول حاجتين لسه يقدر يأذيهم، مع إنه مش administrator.

## Solution
1. الإجابة على حسب جهازك. الـ system services غالبًا شغالة كـ root أو SYSTEM؛ والـ browser المفروض لأ.
2. الحسبة 2^32 / 2^12 = 2^20، يعني حوالي مليون page.
3. أي file بتاعك (يقراه أو يمسحه أو يشفّره)، والـ sessions المتخزنة في الـ browser، وأي حاجة ليك وصول ليها على الـ network.
