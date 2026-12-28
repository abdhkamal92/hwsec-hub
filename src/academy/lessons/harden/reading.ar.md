الصفحة دي بتفترض إنك استخدمت Linux شوية، بس عمرك ما اضطريت تأمّنه. بتغطي server واحد في البيت أو workstation في المعمل إنت اللي بتديره. درس 2.1 بيشرح الـ processes والـ kernel؛ وأفكار الـ VPN والـ firewall جاية من درس 1.3.

## نبدأ من الصفر
**يعني إيه server.** كمبيوتر عليه برامج مستنية requests من كمبيوترات تانية. ممكن يكون صندوق صغير في البيت. كلمة "server" دور، مش hardware مخصوص.

**الـ request بيلاقي برنامجه إزاي.** الجهاز ليه network address. وكل برنامج بيستنى ليه رقم **port**. المتعارف عليه إن HTTPS بيستخدم 443 و SSH بيستخدم 22.

**بتشتغل عليه إزاي.** الـ server غالبًا مالوش شاشة. من اللابتوب بتفتح **terminal** وتتصل بـ **SSH**. وفيه **shell** على الـ server بيقرا كل سطر تكتبه، ويشغّل البرنامج اللي سمّيته، ويرجّع لك الـ output.

أربع commands تعرف شكلهم: `ls -l` بيعرض الملفات بأصحابها وصلاحياتها؛ `cd /var/log` بينقلك لـ folder تاني؛ `cat notes.txt` بيطبع file؛ `sudo apt update` بيشغّل command واحد بحقوق root (هنا بيحدّث قايمة الـ updates على Debian أو Ubuntu).

**الحاجات عايشة فين.** شجرة folders واحدة بتبدأ من `/`. الـ `/home/you` فيه ملفاتك، و `/etc` الـ settings، و `/usr` البرامج المثبتة، و `/var/log` السجلات، و `/tmp` مساحة مؤقتة.

**تثبت إنت مين.** يا إما password، يا إما **key pair**: رقمين تابعين لبعض. الـ **private key** بيفضل على اللابتوب. والـ **public key** بيتنسخ على الـ server. الـ server بيبعت challenge، واللابتوب بيوقّعه، والـ server بيراجع الـ signature بالـ public key. والـ secret عمره ما بيتنقل.

**تشبيه من الحياة.** الـ server مكتب ليه شبابيك خدمة مترقمة؛ والـ firewall هو الحارس اللي بيقرر الجمهور يوصل لأنهي شبابيك. التشبيه بيقع لأن غرباء من الـ internet كله يقدروا يجربوا الشباك آلاف المرات في اليوم، بصبر وأوتوماتيك.

| الكلمة | معناها |
| Server / client | الطرف اللي مستني requests / الطرف اللي بيطلب |
| Port | الرقم اللي بيختار البرنامج |
| Terminal / shell | الشباك النصي / البرنامج اللي بيقرا الـ commands |
| root | الحساب اللي بيعدي تقريبًا من كل check |
| sudo | بيشغّل command واحد بحقوق حساب تاني، غالبًا root |
| User / group | حساب / مجموعة حسابات ليها اسم |
| SSH | اختصار Secure Shell، دخول متشفر من بعيد |
| Key pair, passphrase | الـ private والـ public key؛ والـ password اللي بتقفل الـ private |
| Fingerprint | ملخص قصير بيميز key |
| Firewall | فلتر على أنهي connections تعدي |
| VPN | اختصار virtual private network، نفق متشفر لـ network |
| LUKS | صيغة تشفير الـ disk المعتادة في Linux |
| TPM | اختصار Trusted Platform Module، chip يقدر يشيل keys |
| Patch | update بيقفل ثغرة |
| Secret | password أو key أو token بيدي وصول |

## Users و root والملكية
الـ Linux بيحط owner (user ID) و group على كل file وكل process. لما process تفتح file، الـ kernel بيقارنهم. الـ **root** (user ID 0) بيعدي تقريبًا من كل check، فاشتغل كمستخدم عادي واستخدم `sudo` لـ commands منفردة. وشغّل كل service تحت حساب لوحدها، عشان ثغرة في الـ web server تدي حقوق الـ web server بس.

## الـ Permissions
الـ `ls -l` بيوريك حاجة زي `-rw-r-----`. أول حرف هو النوع. بعده تلات مجموعات من read و write و execute، للـ **owner** والـ **group** والـ **others**. بالأرقام: r = 4 و w = 2 و x = 1، يعني الـ file ده `640`.

| Mode | معناه | استخدامه المعتاد |
| 600 | الـ owner يقرا ويكتب | private keys, password files |
| 644 | الـ owner يكتب، والكل يقرا | مستندات عادية |
| 750 | الـ owner كله، والـ group يقرا ويدخل | project folder |
| 777 | الكل يعمل كل حاجة | تقريبًا دايمًا غلطة |

فيه تفصيلتين بيفاجئوا أي حد جديد. الـ kernel بيستخدم class **واحدة** بس: لو إنت الـ owner، الـ bits بتاعت الـ owner هي اللي بتقرر، حتى لو "others" عندهم أكتر. وللـ folders، الـ `r` بتعرض الأسماء، والـ `x` بتخليك تعدي، والـ `w` (مع `x`) بتخليك تعمل وتغير اسم وتمسح entries. يعني مسح الـ file معتمد على الـ folder بتاعه.

البرنامج اللي **setuid** بيشتغل بحقوق صاحبه. الـ `passwd` محتاجة ده عشان تحدّث ملف الـ passwords. وثغرة في برنامج setuid-root بتدي root، فخليهم قليلين. الـ **Capabilities** بتقسم قوة root لأجزاء، زي فتح port رقمه صغير، فالـ service مش لازم تبقى root.

## الـ SSH
الـ SSH بيديك command line متشفر على جهاز بعيد. وبيعمل authentication للطرفين.

1. الـ server بيثبت نفسه بالـ **host key** بتاعه. أول مرة، قارن الـ fingerprint باللي بتقراه على الـ server نفسه (`ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`). والـ client بيحفظه في `known_hosts`.
2. إنت بتثبت نفسك بالـ key pair بتاعك: `ssh-keygen -t ed25519`، ومعاه passphrase. النص الـ public بيروح في `~/.ssh/authorized_keys` على الـ server (`ssh-copy-id`). والنص الـ private عمره ما بيسيب جهازك.
3. بعد ما تجرب الدخول بالـ key في session تانية، حط `PasswordAuthentication no` في الـ SSH configuration بتاع الـ server واعمل reload.

الـ keys مش هتنفع لو اللابتوب مصاب والـ key مفتوح.

## الـ Disk encryption
الـ **LUKS** بيشفّر partition كاملة. volume key عشوائي بيشفّر الـ data، والـ passphrase بتاعتك بتفتح نسخة من الـ key ده. بيحمي جهاز **مقفول** أو disk اتشال. ما بيحميش نظام شغال ومفتوح. الـ server اللي من غير شاشة محتاج فتح من بعيد أو key مربوط بـ TPM؛ والفتح بالـ TPM من غير PIN معناه إن الحرامي اللي يشغّل الجهاز كله هيلاقي disk مفتوح، وفاضله بس يعدي الـ login. اعمل backup للـ LUKS header، وخلي recovery passphrase في مكان تاني.

## Patching و services و secrets
- شغّل الـ security updates الأوتوماتيك (`unattended-upgrades` على Debian و Ubuntu). واعمل restart بعد kernel updates.
- اعمل upgrade قبل ما الـ distribution تخرج من الدعم.
- الـ `ss -tlnp` بيعرض الـ services اللي مستنية connections. شيل اللي مش محتاجه، وامنع الـ incoming connections افتراضيًا (مثلًا بـ `ufw`).
- ابعد الـ secrets عن الكود وعن Git. الـ secret اللي اتعمله commit لازم **يتلغي** (revoked)، لأن الـ history والـ clones محتفظين بيه.
- اعمل backups، ونسخة منهم مفصولة، وجرب الـ restore.

| الإجراء | بيغطي | ما بيغطيش |
| Least privilege | service مكسورة | ثغرة kernel بتدي root |
| SSH keys | تخمين الـ passwords | key مسروق وهو مفتوح |
| Disk encryption | السرقة والجهاز مقفول | مهاجم على النظام وهو شغال |
| Updates | الثغرات المعروفة | الثغرات المجهولة |
| Offline backup | ransomware، وموت الـ disk | سرقة الـ data |

## Exercise
على جهازك إنت بس.

1. الـ owner والـ group والـ others يقدروا يعملوا إيه بـ file الـ mode بتاعه `754`؟
2. file صلاحياته `-r--------` وإنت صاحبه، في folder تقدر تكتب فيه. تقدر تقراه، تغيره، تمسحه؟
3. شغّل `ss -tlnp`. لكل port مستني، قول مين محتاجه.
4. الـ repository history بتاعك فيه API key شلته الأسبوع اللي فات. تعمل إيه؟

## Solution
1. الـ Owner: read, write, execute. الـ Group: read و execute. الـ Others: read.
2. تقراه: آه. تغير محتواه: لأ (مع إنك كـ owner تقدر تضيف الـ write bit الأول). تمسحه: **آه**، الـ folder هو اللي بيقرر.
3. الإجابة على حسب الجهاز. أي حاجة مستنية على `0.0.0.0` ممكن توصلها من الـ network؛ و `127.0.0.1` من الجهاز نفسه بس.
4. **الغي** الـ key عند الـ provider، وطلّع واحد جديد، وراجع الـ usage logs، وبعدها بس فكّر تنضّف الـ history.
