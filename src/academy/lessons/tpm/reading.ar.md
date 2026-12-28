الـ TPM شاهد صغير موثوق جوه كمبيوتر مش موثوق. هنا هنشرح الخدمتين المهمين، الـ measuring والـ sealing، وليه السكة للـ chip غالبًا أضعف من الـ chip نفسه.

## بيعمل إيه
الـ TPM 2.0 فيه protected memory، و random generator، وكام algorithm، وعلى الأقل 24 من الـ Platform Configuration Registers (PCRs). هو بطيء و passive: بيرد على commands وما بيتحكمش في حاجة.

الـ **Measuring.** كل boot stage بتعمل hash للي بعدها وبتعمل extend لـ PCR قبل ما تسلّمها:

```
PCR_new = SHA-256( PCR_old || SHA-256(component) )
```

الـ PCR ما ينفعش يتكتب فيه مباشرة. الـ malware اللي بيبدأ بعد كده يقدر يضيف entries، بس ما يقدرش يشيل بتاعته. وعشان يوصل لقيمة هو عايزها، لازم يكسر الـ hash.

الـ **Sealing.** الـ TPM بيشفّر secret ومعاه policy، مثلًا "بس لو PCR 7 فيه القيمة دي". لو نظام تاني اشتغل، الـ TPM بيرفض.

الـ **Quoting.** الـ TPM بيوقّع قيم الـ PCR ومعاها nonce من الـ verifier، زي درس 6.4.

## أربع أشكال
| الشكل | العزل | الضعف المعتاد |
| Discrete chip | silicon خاص بيه، متختبر ضد هجمات | الـ bus للـ processor |
| Integrated | block جوه الـ chipset أو الـ processor | بيشارك الـ supply والـ die |
| Firmware TPM | برنامج في trusted environment | الـ bugs والـ glitches بتاعت الـ host |
| Virtual | بيقدمه الـ hypervisor | كويس على قد الـ hypervisor بس |

## حكاية الـ bus
تشفير الـ disk من غير PIN بيشتغل كده: الماكينة بتبدأ، والـ PCRs صح، والـ TPM بيطلّع الـ key، وبيمشي للـ processor على LPC أو SPI، *مكشوف*. في 2024 حد ورّى إنه قراه من laptop في 43 ثانية، بـ microcontroller board بأقل من عشرة دولار.

الـ TPM ما اتكسرش. هو ادّى الـ key للـ software الصح، زي ما اتطلب منه. الـ policy هي الغلطانة. والعلاج:

- **الـ PIN قبل البداية.** الـ TPM بيطلّع الـ key بيه بس، وبيعد المحاولات الغلط.
- **الـ Parameter encryption.** الـ TPM 2.0 يقدر يشفّر الـ parameters بتاعت الـ session على الـ bus. لازم الـ software يستخدمها، ولازم يعرف الـ public key الحقيقي بتاع الـ TPM. غير كده حد بيقعد في النص.
- **الـ Integration**، عشان ما يبقاش فيه bus على الـ board.

والـ integration ليه خطره كمان. في 2023 باحثين طلّعوا secrets من firmware TPM بـ voltage glitch على الـ secure processor اللي كان بيشغّله.

## الـ Updates بتكسر الـ seals
كل BIOS update بيغير PCR. لو عملت seal لقيم مظبوطة بالحرف، المستخدم بيشوف recovery screen بعد كل update. فيه حلين: اعمل seal لـ PCR 7، اللي بيسجل *مين وقّع* مش *إيه اللي اشتغل*، أو استخدم policy هي نفسها موقّعة، بحيث المصنّع يقدر يوافق على قيم جديدة. الأول مريح وأقل دقة. boot loader قديم موقّع وفيه خرم معروف لسه بيحقق الشرط، لحد ما يتعمله revoke.

> الـ TPM بيثبت إيه اللي اشتغل، وبيحفظ secret لحد ما شرط يتحقق. مش عارف الشرط ده عاقل ولا لأ.

## Exercise
الـ PCR بيبدأ من 0، وبيتعمله extend بـ A وبعدها بـ B.

1. هل الترتيب B, A بيدي نفس القيمة؟ وده مفيد ليه؟
2. الـ Malware M بيبدأ بين A و B. يقدر يستخبى بإنه يعمل extend بحاجة بعدها؟
3. شركة عملت seal للـ disk keys من غير PIN على 500 laptop فيهم discrete TPM. واحد اتسرق وهو مقفول. الـ data في أمان؟

## Solution
1. لأ. الـ H(H(0‖A)‖B) مختلف عن H(H(0‖B)‖A). يعني الـ PCR بيسجل التسلسل مش المجموعة بس.
2. لأ. الـ PCR فيه M خلاص. وعشان يرجع لقيمة A, B محتاج input بيوصل لها، يعني preimage لـ SHA-256.
3. مش ضد حد معاه probe. الحرامي بيشغّله، والـ TPM بيقيس النظام الأصلي وبيبعت الـ key على الـ bus. مع PIN، الحرامي هيحتاج الـ PIN الأول، والـ TPM بيحدد المحاولات.
