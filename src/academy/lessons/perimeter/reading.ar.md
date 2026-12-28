الدرس ده مبني على درس 1.1 (العناوين والـ ports والـ NAT) ودرس 1.2 (الـ TLS). بيجاوب سؤال واحد: بعد ما بقى فيه network، إزاي تقرر مين يكلم مين؟

## نبدأ من الصفر
**إيه وليه.** أول ما الأجهزة تقدر توصل لبعض، الغرباء كمان يقدروا. محتاج طريقة تقول بيها مين يكلم مين.

**تشبيه.** عمارة ليها بواب معاه قايمة (firewall)، وأبواب داخلية بين الأقسام (segmentation)، وممر خاص من بيتك للعمارة (VPN). *التشبيه بيقع فين:* البواب ما بيشوفش وشوش. بيشوف بس العناوين وأرقام الـ ports المكتوبة على الظرف، واللي بيبعت يقدر أحيانًا يزوّرها.

**الـ firewall بيشتغل إزاي، خطوة بخطوة.**
1. packet بتوصل.
2. الـ firewall بيقرا جاية منين، ورايحة فين، وعايزة أنهي port.
3. بينزل على قايمة الـ rules من فوق. أول rule تطابق هي اللي بتقرر: allow أو block.
4. لو مفيش حاجة طابقت، القايمة الكويسة بتنتهي بـ "block".

**الـ VPN بيشتغل إزاي.** الـ packet بتاعتك كلها بتتشفر وتتحط جوه packet تانية رايحة للـ gateway بتاعك. الـ gateway بيشيل اللي بره، ويفك التشفير، ويوصّل اللي جوه كأنك قاعد في المكان.

**كلمات الدرس.**
| الكلمة | معناها |
| Firewall | فلتر بيسمح أو يمنع الـ traffic بـ rules |
| Stateful | بيفتكر الـ connections اللي إنت بدأتها، عشان الردود تعرف ترجع |
| WAF | اختصار Web Application Firewall: بيقرا الـ web requests نفسها |
| Segment, VLAN | جزء مفصول من الـ network |
| Gateway | الجهاز اللي على الحدود والـ traffic بيدخل منه |
| VPN, tunnel | packet متشفرة ماشية جوه packet تانية |
| Identity | الحساب اللي الشخص أو الجهاز معروف بيه |
| Authentication | إنك تثبت إنك صاحب الـ identity دي |
| Authorization | الـ identity دي مسموح لها تعمل إيه |
| MFA | نوعين مختلفين من الإثبات وقت الـ login |
| Zero Trust | وجودك جوه الـ network ما بيكسبكش ثقة؛ كل request بيتراجع |

## الـ Firewalls
الـ **firewall** بيقف على طريق ويطبّق rules على الـ traffic. الـ *packet filter* بيبص على العناوين والـ protocol والـ ports. الـ *stateful* firewall كمان بيحتفظ بـ table للـ connections، فالرد على request بتاعك مسموح، ونفس الـ packet لو جات من غير دعوة بتترمي. والـ *application* firewall (للويب اسمه WAF) بيقرا الـ request نفسه.

الـ rules بتتقري بالترتيب، ولازم تنتهي بـ **deny everything else**. والـ rules مطلوبة في الاتجاهين: فلترة الـ outbound هي اللي بتوقف برنامج مزروع إنه يتصل بصاحبه.

اللي الـ port filter ما يقدرش يعمله: لو port 443 مفتوح للـ web server، يبقى injection attack جوه HTTPS request هيعدي. وما بيشوفش أي حاجة بين جهازين على نفس الـ segment.

## الـ Segmentation
قسّم الـ network الواحدة لكذا واحدة، غالبًا بـ **VLANs** (networks افتراضية عليها tags على نفس الكابلات)، وفلتر بينهم. الهدف مش إنك تمنع أول اختراق، الهدف إنك تحدد هيوصل لإيه. تقسيمة عملية لمعمل صغير: أجهزة المكتب، أجهزة القياس، الأجهزة الذكية والضيوف، الـ servers، والـ management interfaces.

الـ segmentation بتقع في السكوت، عن طريق الاستثناءات: rule اتضافت "ليوم واحد"، جهاز فيه كارتين network، أو administrator password واحدة شغالة على الناحيتين.

## الـ VPNs
الـ **virtual private network** بتشفّر الـ packets بتاعتك وتشيلهم جوه packets تانية لحد gateway، والـ gateway بيفكهم جوه الـ network بتاعته. **WireGuard** بيستخدم مجموعة صغيرة من الـ primitives الحديثة وبيعرف الأطراف بالـ public keys. **IPsec** هي العيلة الأقدم المستخدمة كتير بين المواقع. والـ VPNs المبنية على TLS منتشرة للموظفين اللي بيشتغلوا من بره.

الـ VPN بتحمي الطريق لحد الـ gateway. ما بتحميش اللابتوب، وما بتخبيكش من صاحب الـ gateway، وبتدي اللي سرق الـ login نفس الكرسي بتاعك. في 2021، اختراق Colonial Pipeline استخدم VPN account الـ password بتاعته كانت متسربة ومن غير second factor.

## الـ Zero Trust
التصميم القديم بيثق في اللي جوه. **Zero Trust** (NIST SP 800-207) بيشيل الافتراض ده: مكانك على الـ network مش سبب للثقة. كل وصول لأي resource بيتقرر لكل request لوحده، من الـ identity وحالة الجهاز والـ policy، عن طريق **policy decision point**، وبيتنفذ عند **policy enforcement point** واقف قدام الـ resource.

| السؤال | موديل القلعة | Zero Trust |
| الثقة بتيجي منين؟ | إنك جوه | الـ identity والجهاز والاحتياج، كل مرة |
| لابتوب مسروق جوه | بيوصل لأغلب الحاجات | بيوصل للي الـ identity دي مسموح لها بيه، لو الـ checks عدت |
| التكلفة الأساسية | سور تصونه | identity, inventory, logging, policy |
| النقطة الواحدة اللي تحميها | السور | أنظمة الـ identity والـ policy |

## الـ Attack surfaces
management pages مكشوفة، و remote access accounts منسية، و rules من نوع any-to-any، وأجهزة بتوصّل segmentين ببعض، والـ VPN gateway نفسه، لأنه وشه للـ internet وكان فيه ثغرات خطيرة في منتجات كتير. خليه دايمًا متحدّث وتابع الـ logs بتاعته.

## Exercise
1. ارسم الـ network بتاعت بيتك. علّم على كل جهاز، وبعدين ارسم الحيطان اللي نفسك فيها.
2. اكتب الـ firewall rules (from, to, port, action) عشان الـ internet يوصل بس لـ web server على 443، ولابتوبك بس هو اللي يوصل للـ SSH بتاعه.
3. صاحبك بيقول "أنا بستخدم VPN، فالـ phishing مش هيأذيني". رد عليه في جملتين.
4. IoT sensor محتاج بس يبعت data لعنوان cloud واحد. تكتبله أنهي rule؟

## Solution
1. الرسمة الكويسة بتفصل على الأقل **الأجهزة الذكية والضيوف** عن الأجهزة اللي عليها شغلك.
2. الـ rules بالترتيب: اسمح any → web server, 443. اسمح laptop → web server, 22. **امنع** any → any. مع stateful firewall الردود مش محتاجة rule.
3. الـ VPN بتحمي **الطريق**، مش قراراتك. صفحة login مزيفة بتشتغل من جوه الـ tunnel زي ما بتشتغل من بره.
4. اسمح للـ sensor يوصل للعنوان والـ port دول (ومعاهم DNS والوقت لو محتاجهم)، و**امنع كل الـ traffic التاني**، داخل وخارج.
