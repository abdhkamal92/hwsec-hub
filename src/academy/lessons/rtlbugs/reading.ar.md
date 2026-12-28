الـ functional verification بتورّي إن التصميم بيعمل اللي المفروض يعمله. الـ security verification لازم تورّي إنه ما بيعملش أي حاجة تانية. هنا هنجمع الأنماط اللي ورا أغلب RTL security bugs ونحوّلها لأسئلة review.

## المطلوب بالسالب
"الـ debug port بيعرض الـ key لما يكون مفتوح" ممكن تتختبر بمثال واحد. "الـ debug port *عمره* ما يعرض الـ key لما يكون مقفول" دي جملة عن كل الـ modes، وكل الـ sequences، وكل الـ resets. اكتب كل security requirement بالشكل التاني: asset، وشرط، وكلمة "عمره ما" (never).

```
always @(*)
  if (unlocked | test_mode)  dbg_out = key;     // the bug
  else                       dbg_out = 0;
```

كان فيه tests للـ locked وللـ unlocked. لكن الجمع بين locked و test mode ما حدش سأل عنه.

## المشتبه فيهم المعتادين
| النمط | بيحصل إيه | سؤال الـ review |
| الـ Debug أو الـ scan بيوصل لـ secret | الـ key ممكن يطلع بالـ shift | هل كل secret بيتمسح عند الدخول لـ test mode؟ |
| Incomplete reset | الـ key بيعيش بعد warm reset | أنهي registers مالهاش reset، وهل شايلة secrets؟ |
| Address decoding | alias بيوصل لـ protected register | هل الـ upper address bits بتتراجع؟ |
| Late permission check | الـ data على الـ bus قبل ما الـ check يخلص | هل الـ data عليها gate من النتيجة؟ |
| Lock register | ممكن يتكتب تاني، أو بيعمل reset مع peripheral | هل هو write-once لحد الـ power-on reset؟ |
| Uninitialised value | بيبقى X في الـ simulation، و 0 أو 1 في الـ silicon | هل فيه X في security signal؟ |

الـ CWE list بتاعت MITRE فيها قسم hardware بالأصناف دي. وهي template كويس لورقة review.

## الـ State machines
خد 5 states في 3 flip-flops: فيه تلات codes مش مستخدمة. في الـ simulation عمرها ما بتحصل. الـ glitch بيوصلها. من غير safe default الماكينة ممكن تعلّق هناك، أو decoder بيستخدم bit واحد بس يقرا "authorised".

- اعمل encode بمسافة تلاتة على الأقل بين الـ states. ساعتها flip واحد عمره ما يطلّع state سليمة تانية.
- ابعت كل invalid code لـ alarm state ما بتخرجش منها غير بـ reset.
- قول للـ synthesis يحتفظ بيها. غير كده الأداة بتشوف إن الـ code ما بيتوصلوش وتشيل حمايتك.

## العدو اللي بيساعدك
الـ synthesis بيحافظ على الوظيفة، مش على الأمان. بيدمج الـ duplicate registers (اللي هم الـ redundant check بتاعك)، وبيشيل الـ writes "اللي مالهاش لازمة" (اللي هي مسحك للـ key)، وبيعيد ترتيب الـ masked logic. كل حماية محتاجة constraint يحافظ عليها، ومراجعة على الـ netlist إنها لسه موجودة. طريقة بسيطة: عِد الـ instances بتاعت الـ module المحمي قبل وبعد.

## عادات بتكسّب
1. اكتب الـ assets، وكل واحد عايش فين.
2. module واحد هو اللي بيقرر الوصول، مش كل block لنفسه.
3. كل حاجة ممنوعة إلا لو مسموحة.
4. الـ secrets بتتمسح عند الـ reset والـ test والـ error والـ power-down.
5. الـ security signals ليها أكتر من bit واحد، وإنذار للقيم غير القانونية.
6. شخص تاني بيراجع كل تغيير في الـ security logic، حتى لو "مجرد timing fix".

> الـ test bench فيه الأسئلة اللي المصمم فكر فيها. والـ bug في السؤال اللي ما حدش فكر فيه.

## Exercise
الـ register block عنده 12-bit address bus. الـ decoder بيراجع `addr[7:0]` بس. الـ key في 0x040 ومسموح يقراه الـ secure masters بس. والقاعدة بتقارن العنوان كله: `if (addr == 12'h040 && !secure) deny;`

1. الـ key بيظهر في كام عنوان؟
2. قول عنوان master عادي يقدر يقراه منه.
3. اقترح تصليحين، وقول أنهي أمتن.

## Solution
1. فيه أربع bits متجاهلة، يعني 16 عنوان.
2. مثلًا 0x140. القاعدة مش بتطابق، والـ decoder بيختار الـ key register.
3. يا تعمل decode للـ 12 bits كلهم وترجّع error للعناوين المجهولة، يا تحط الـ check *ورا* الـ decoder على الـ select signal بتاع الـ register: `deny = sel_key && !secure`. التاني أمتن، لأن المراجعة والوصول ساعتها بيستخدموا نفس الـ signal وما يقدروش يختلفوا. اعمل الاتنين.
