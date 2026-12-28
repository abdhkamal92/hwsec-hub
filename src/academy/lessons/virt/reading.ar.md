الصفحة دي بتفترض إنك عارف درس 2.1: الـ processes والـ kernel والـ system calls. بتشرح إزاي جهاز واحد بيبان كأنه كتير، والـ container هو إيه فعلًا، وكل حيطة قوية قد إيه.

## نبدأ من الصفر
**المشكلة.** عندك كمبيوتر واحد وتلات شغلانات: web server، و database، و script تجريبي. على operating system واحد بيشتركوا في الملفات والـ network والمصير: اكسر واحد فيهم وإنت واقف جنب الباقي. تلات كمبيوترات هيفصلوهم، بس بتلات أضعاف الـ hardware.

**الحل الأول: virtual machine.** برنامج اسمه **hypervisor** بيقلّد كمبيوتر كامل. وإنت بتثبت عليه operating system كامل.
1. بتدي الـ virtual machine شوية processor cores و memory و virtual disk، وده في الحقيقة file.
2. الـ guest system بيعمل boot زي ما بيعمل على hardware حقيقي بالظبط.
3. لما يعمل حاجة حساسة، الـ processor بيسلّم التحكم للـ hypervisor، وهو بيعمل الشغل جوه الحدود اللي إنت حطيتها.
4. تقدر تحفظ **snapshot** وترجع له، أو تمسح الماكينة كلها.

**الحل التاني: container.** لا كمبيوتر تاني ولا kernel تاني. process عادية بنورّيها عالم صغير: ملفاتها هي، وقايمة processes خاصة بيها، و network خاصة بيها.
1. الـ **image** باكدج فيها برنامج ومعاه الـ libraries والملفات اللي محتاجها.
2. أداة زي **Docker** بتشغّل process من الـ image.
3. الـ Linux kernel بيطبّق **namespaces** (الـ process بتشوف إيه) و **cgroups** (مسموح لها تستهلك قد إيه).
4. امسح الـ container، والـ image لسه موجودة تبدأ منها واحد جديد.

**تشبيه من الحياة.** الـ virtual machine بيت لوحده؛ والـ container أوضة مقفولة في شقة مشتركة. التشبيه بيقع مرتين: "البيوت" لسه واقفة على نفس الـ processor وممكن تسرّب آثار من الـ caches بتاعته، و"الأوضة" ممكن تتفتح أوسع بكتير من اللي صاحبها كان عايزه بـ option واحد في الـ command line.

**الأجزاء مع بعض.** الـ hardware عليه host kernel أو hypervisor. فوق الـ hypervisor فيه guests كل واحد بالـ kernel بتاعه. وفوق الـ host kernel فيه containers بتشترك فيه.

| الكلمة | معناها |
| Host / guest | النظام الحقيقي / النظام اللي جوه virtual machine |
| Hypervisor | software بيعمل virtual machines ويشغّلها |
| Type 1 / type 2 | hypervisor على الـ hardware / على operating system |
| VT-x, AMD-V, EL2 | دعم الـ processor للـ hypervisors (Intel, AMD, ARM) |
| Snapshot | حالة محفوظة ترجع لها |
| Container | process شايفة عالمها بس، وبتشترك في الـ kernel |
| Image | الملفات المتجمعة اللي الـ container بيبدأ منها |
| Docker | أداة منتشرة بتبني images وبتشغّل containers |
| Dockerfile | وصفة بناء الـ image |
| Registry | server بيخزن images |
| Daemon | برنامج شغال في الخلفية |
| Socket | هنا يعني الباب المحلي اللي الـ daemon بياخد منه الأوامر |
| Namespace / cgroup | بيحدد الـ process تشوف إيه / تستهلك قد إيه |
| seccomp | فلتر على الـ system calls اللي الـ process تقدر تعملها |
| Sandbox | أي قفص بيقلل اللي البرنامج يقدر يعمله |
| microVM | virtual machine صغيرة وسريعة جدًا |
| Emulated device | hardware متقلّد بـ software عشان الـ guest |

## الـ virtualisation موجودة ليه
لو كل service على جهاز لوحدها، بتضيّع hardware. ولو services كتير على نظام واحد مباشرة، عطل أو اختراق في واحدة يوصل للباقي. الـ virtualisation بتدي فصل من غير ما تشتري أجهزة زيادة.

## التلات صناديق
| | Virtual machine | Container | Sandbox |
| هو إيه | كمبيوتر كامل بيقدمه software | process ليها رؤية خاصة | أي تقييد على برنامج |
| الـ Kernel | بتاعها هي | بتاع الـ host | بتاع الـ host |
| معمول بـ | hypervisor بمساعدة CPU features | namespaces و cgroups في Linux | seccomp، وقواعد الـ browser، وحاجات شبهها |
| الوزن | تقيلة، بتبدأ في عشرات الثواني | خفيف، بيبدأ في حوالي ثانية | خفيف جدًا |

الـ **hypervisor** يا إما بيشتغل على الـ hardware مباشرة (type 1)، يا إما كبرنامج على operating system (type 2، زي VirtualBox). الـ Intel VT-x والـ AMD-V بيضيفوا mode فوق الـ guest kernel. على ARM ده اسمه EL2.

## الـ Docker بيشتغل إزاي
1. الـ **Dockerfile** بيكتب base image والخطوات اللي بتضيف الـ software بتاعك.
2. لما تبنيه بيطلع **image**: رصّة layers للقراية بس.
3. لما تشغّل الـ image بيتعمل **container**: writable layer فوق، و **namespaces** عشان رؤيته الخاصة للـ processes والملفات والـ network، و **cgroups** للحدود.
4. service في الخلفية، الـ Docker daemon، هي اللي بتعمل الشغل ده. وغالبًا شغالة كـ **root**.
5. الـ images بتتشارك عن طريق **registries**. لما تعمل pull لواحدة، إنت بتشغّل كود حد تاني جمّعه.

على Windows و macOS، الـ Docker Desktop بيشغّل Linux containers جوه virtual machine.

## الـ Attack surfaces
- **Configuration.** الـ option `--privileged` بيشيل أغلب القيود. host folder معمول له mount ممكن يتغير من جوه. و Docker socket معمول له mount بيخلي الـ container يطلب من الـ daemon container جديد بوصول كامل للـ host.
- **Runtime bugs.** الـ CVE-2019-5736 خلت root process جوه container تكتب فوق الـ `runc` binary بتاع الـ host.
- **Kernel bugs.** kernel واحد بيخدم كل الـ containers، فثغرة واحدة هناك ممكن تعدي كل الحيطان.
- **Emulated devices.** الـ VENOM (CVE-2015-3456) كانت ثغرة في الـ virtual floppy controller بتاع QEMU، والـ guest يقدر يستخدمها عشان يكتب جوه الـ host process.
- **Shared hardware.** الـ guests اللي على نفس الـ processor بيشتركوا في الـ caches. والـ side channels من عيلة Spectre تقدر تعدي حدود الـ software هو اللي فارضها.

## الدفاعات وحدودها
| الدفاع | تأثيره | حدوده |
| شغّل كمستخدم عادي جوه الـ container | الاختراق حقوقه أقل | ثغرة kernel ممكن برضه تدي root |
| شيل capabilities، وسيب seccomp شغال | أبواب أقل للـ kernel | فيه برامج محتاجة الأبواب دي |
| ملفات للقراية بس، ومن غير socket | حاجات أقل تتغير | ما بيمنعش قراية الـ data |
| images موثوقة ومتحدّثة | ثغرات معروفة أقل | الثغرات المجهولة فاضلة |
| virtual machine للكود المجهول | kernel منفصل | أتقل، والـ hypervisor ممكن يبقى فيه ثغرات |

## في شغلك إنت
استخدم containers عشان تخلي services بتاعتك مرتبة ومفصولة. ولكود ما بتثقش فيه، أو AI agent بيشغّل commands، استخدم virtual machine ما عليهاش keys ولا research data، وارميها بعد كده.

## Exercise
على جهاز بتاعك:

1. service شغالة في container بـ `-v /home/you:/data` و `--privileged`. قول حاجتين الاختراق يقدر يعملهم.
2. أعد كتابة الـ run command بحيث الـ container يقدر يقرا folder واحد بس.
3. زميلك بيقول الـ container آمن زي الـ virtual machine لأن ليه file system خاص بيه. إيه الغلط؟

## Solution
1. يقرا أو يدمر كل حاجة في الـ home folder بتاعك، ويستخدم الـ privileged access عشان يوصل لأجهزة الـ host وياخد الجهاز كله.
2. شيل `--privileged`، واستخدم `-v /home/you/input:/data:ro`، ومعاها `--user` على مستخدم عادي.
3. الـ file system الخاص ده مجرد رؤية. كل الـ containers بتنادي نفس الـ host kernel، فثغرة في الـ kernel بتعدي الحدود.
