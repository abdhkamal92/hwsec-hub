الصفحة دي بتفترض إنك عمرك ما شغّلت أي حاجة على cloud. ومبنية على درس 0.6 (الـ authorization) والدروس من 1.1 لـ 1.5.

## نبدأ من الصفر
**إيه وليه.** عشان تشغّل خدمة محتاج كمبيوترات و disks و network وحد ياخد باله منهم. الـ **cloud** يعني تأجّر ده من provider بالساعة أو بالاستهلاك بدل ما تشتريه.

**تشبيه.** كهربا من الشبكة العامة بدل ما يبقى عندك مولد. *التشبيه بيقع فين:* الكهربا مش شايلة أي سر من أسرارك. في الـ cloud الـ data بتاعتك قاعدة على أجهزتهم، والـ settings بتاعتك إنت هي اللي بتقرر مين يقدر يجيبها.

**بتشتغل إزاي، خطوة بخطوة.**
1. بتفتح حساب. وبيبدأ بـ identity واحدة قادرة على كل حاجة.
2. إنت (أو script) بتبعت request: "اعمل server بـ memory قد كده".
3. الـ provider بيراجع مين اللي وقّع الـ request، والقواعد بتسمح ولا لأ.
4. الـ **hypervisor** بيقتطع **virtual machine** من server حقيقي.
5. بتستخدمها من الـ network، وبتدفع طول ما هي موجودة، وبتمسحها لما تخلص.

**الأجزاء.** الـ **Compute** بيشغّل البرامج. الـ **Storage** بيحفظ الـ data. الـ **Network** بيقرر إيه يوصل لإيه. والـ **IAM** (identity and access management) بيقرر مين يعمل إيه، وكل الأجزاء التانية بتسأله.

**كلمات الدرس.**
| الكلمة | معناها |
| Virtual machine | كمبيوتر معمول بـ software على كمبيوتر حقيقي مشترك |
| Hypervisor | البرنامج اللي بيعمل الـ virtual machines ويفصل بينها |
| Container, function | وحدات أصغر بتشغّل برنامج من غير ماكينة كاملة ليك |
| Bucket | مخزن ملفات ليه اسم في الـ object storage |
| IaaS, PaaS, SaaS | تأجير infrastructure، أو platform، أو software جاهز |
| Principal, action, resource | مين، بيعمل إيه، على أنهي حاجة |
| Policy, role | الصلاحيات المكتوبة، ومجموعة منها ممكن تتلبس مؤقتًا |
| Credential | الـ key أو الـ password اللي بيثبت الـ identity |
| Metadata service | عنوان داخلي الـ virtual machine بتقرا منه معلومات عن نفسها، ومنها keys مؤقتة |
| SSRF | اختصار Server-Side Request Forgery: تضحك على server يبعت request بدالك |

## هو إيه
الـ cloud computing يعني computing resources متأجرة على network، بتبدأ وتقف عند الطلب عن طريق API، وبتدفع على قد الاستخدام (NIST SP 800-145). الـ server الحقيقي الواحد الـ **hypervisor** بيقسمه لـ virtual machines كتير (درس 2.3).

| المستوى | إنت بتدير | مثال |
| Infrastructure (IaaS) | الـ operating system وكل اللي فوقه | virtual machine |
| Platform (PaaS) | الكود والـ data | application أو database مُدارة |
| Software (SaaS) | المستخدمين والـ data | web mail، أو موقع بيستضيف الكود |

## الأجزاء
الـ **Compute** (virtual machines و containers و functions)، والـ **storage** (object storage في "buckets"، و disks، و databases)، والـ **network** (private networks و firewall rules)، والـ **identity and access management** اللي بيقرر في كل request.

## المسؤولية المشتركة
الـ provider بيأمّن المباني والـ hardware وطبقة الـ virtualisation. والعميل بيأمّن الـ identities والصلاحيات، والـ configuration، والـ data، وأي كود وأنظمة بيشغّلها. الخط بيتحرك مع المستوى، بس **الـ data ومين يقدر يوصلها دايمًا مسؤوليتك إنت**.

## الـ Identity هي السور
الـ policy بتقول: الـ **principal** ده يقدر يعمل الـ **action** ده على الـ **resource** ده، بالشروط دي. ادي بس اللي محتاجينه. وادي البرامج **roles** بتطلّع credentials مؤقتة بدل keys مكتوبة في files. واحمي الناس بـ MFA، وسيب الـ root account القادر على كل حاجة من غير استخدام.

## قضية Capital One، سنة 2019
مهاجم استغل web application firewall إعداداته غلط، وخلى الـ server يطلب من الـ **instance metadata service**، عنوان ما حدش يوصله غير من جوه الماكينة، فرجّع credentials مؤقتة بتاعت الـ role بتاع الـ server. الـ role ده كان يقدر يعمل list ويقرا storage buckets كتير. اتاخدت data حوالي 106 million شخص (رقم الشركة). كان لازم ضعفين منفصلين: **server-side request forgery**، و **role واسع زيادة**. الـ providers دلوقتي بيقدموا metadata service أقوى بتطلب session token، وده بيمنع الشكل البسيط من الـ request ده.

## الأخطاء المنتشرة
buckets مفتوحة للعامة، و keys جوه repositories، و wildcard permissions، و management ports مفتوحة على الـ internet، و logging مقفول، ومفيش حد للصرف، فالـ keys المسروقة بتطلّع فاتورة كبيرة في تعدين cryptocurrency.

## Exercise
1. أجّرت virtual machine وشغّلت عليها database. مين اللي بيعمل patch للـ database؟
2. أعد كتابة "allow any action on any resource" لـ script كل شغله إنه يرفع نتايج.
3. عملت commit لـ cloud key في public repository من عشر دقايق. اكتب خطواتك بالترتيب.
4. أنهي تغييرين كان كل واحد فيهم هيقلل ضرر اختراق Capital One؟

## Solution
1. **إنت**. مع managed database service كان الـ provider هيعملها.
2. اسمح **بالـ upload action بس**، على **الـ results bucket بس**، لـ role الـ script بيلبسه.
3. **عطّل الـ key**، واعمل واحد جديد، واقرا الـ **logs** عشان تشوف الـ key القديم اتستخدم في إيه، وشيل أي حاجة المهاجم عملها، وبعدين نضّف الـ repository.
4. **metadata service أقوى** (أو تصليح الـ request forgery)، و **role محدود** بالكام bucket اللي الـ server محتاجهم.
