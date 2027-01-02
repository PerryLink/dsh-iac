<div align="center">

# dsh-iac

**DSH के लिए सख्त रीड-ओनली Terraform / OpenTofu `plan.json` जोखिम विश्लेषक, FinOps मासिक लागत अनुमानक, ड्रिफ्ट डिटेक्टर और REP v1 समीक्षा एक्सपोर्टर**

> Digital Staff Hub (DSH) `0.3.x / 0.4.x` के लिए निर्मित · Node `^24.22.3 || >=26.13.1` · Cordis ID `perrylink-iac-guard`

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · **हिन्दी** · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

</div>

## मुख्य विशेषताएँ

- **परिवर्तन सारांश और SHA-256 एंकर**: `terraform show -json` / `tofu show -json` से बने `plan.json` का विश्लेषण कर `create`, `update`, `replace`, `destroy` संख्या और स्रोत SHA-256 सारांश देता है।
- **उच्च-जोखिम व सार्वजनिक एक्सपोज़र पहचान**: स्टेटफुल संसाधनों (RDS, S3, KMS, VPC/Subnet) के विनाश/प्रतिस्थापन, IAM वाइल्डकार्ड (`"Action": "*"` / `"Resource": "*"`) और `0.0.0.0/0` संवेदनशील पोर्ट एक्सपोज़र को चिह्नित करता है।
- **FinOps लागत अंतर व ड्रिफ्ट जांच**: अंतर्निहित संदर्भ मूल्य से मासिक USD लागत प्रभाव का अनुमान लगाता है और `resource_drift` प्रविष्टियां जांचता है।
- **सख्त रीड-ओनली व दोहरी निष्पादन रोक**: डिफ़ॉल्ट `readOnly: true` व `blockApplyExecution: true` के साथ हैंडलर और `tools/pre-execute` दोनों स्तरों पर `apply`, `destroy` और `state rm` रोकता है।

## त्वरित शुरुआत

अपने DSH प्रोफ़ाइल में प्लगइन इंस्टॉल करें:

```bash
dsh plugin --profile <name> add dsh-iac
```

स्थानीय `plan.json` फ़ाइल देकर रिलीज़ से पहले `iac_plan_summary`, `iac_diff_risks` और `iac_estimate_cost` चलाएँ।

## अंतर्निहित टूल

| टूल | एक्सेस | उद्देश्य |
| --- | --- | --- |
| `iac_plan_summary` | रीड-ओनली | `plan.json` से create, update, replace और destroy गणना व SHA-256 सारांश निकालें। |
| `iac_diff_risks` | रीड-ओनली | स्टेटफुल संसाधन destroy/replace, IAM वाइल्डकार्ड और `0.0.0.0/0` पोर्ट एक्सपोज़र स्कैन करें। |
| `iac_estimate_cost` | रीड-ओनली | नियोजित इन्फ्रास्ट्रक्चर परिवर्तनों का मासिक FinOps USD लागत अंतर अनुमानित करें। |
| `iac_check_drift` | रीड-ओनली | `plan.json` में दर्ज आउट-ऑफ़-बैंड `resource_drift` प्रविष्टियों की जांच करें। |
| `iac_export_review` | वर्कस्पेस एक्सपोर्ट | `plan.json` SHA-256 एंकर के साथ Markdown + REP v1 प्री-रिलीज़ समीक्षा रिपोर्ट एक्सपोर्ट करें। |

## कॉन्फ़िगरेशन

| कुंजी | प्रकार | डिफ़ॉल्ट | विवरण |
| --- | --- | --- | --- |
| `readOnly` | `boolean` | `true` | क्लाउड इन्फ्रास्ट्रक्चर में बिना कोई बदलाव किए सख्त रीड-ओनली विश्लेषण लागू करें। |
| `maxSummaryBytes` | `number` | `8192` | मॉडल को लौटाए गए सारांश के लिए अधिकतम बाइट बजट (G8)। |
| `blockApplyExecution` | `boolean` | `true` | हैंडलर और `tools/pre-execute` दोनों स्तरों पर `apply`, `destroy` और `state rm` अवरुद्ध करें। |

पूर्ण विवरण के लिए [docs/configuration.md](docs/configuration.md) देखें।

## इकोसिस्टम और सुरक्षा सीमा

- **स्थानीय रीड-ओनली, शून्य क्लाउड राइट एक्सेस**: केवल वर्कस्पेस की `plan.json` फ़ाइल पढ़ता है, किसी क्लाउड राइट क्रेडेंशियल या लाइव परिवर्तन की आवश्यकता नहीं।
- **REP v1 ऑडिट योग्य साक्ष्य**: `iac_export_review` प्री-रिलीज़ साइन-ऑफ़ के लिए हैश-एंकर की गई संरचित समीक्षा रिपोर्ट तैयार करता है।

## विकास और लाइसेंस

```bash
pnpm run check
```

टाइपचेक, बिल्ड, यूनिट टेस्ट, `G1–G8` गेट और 11-भाषा README सिंक जांच चलाता है। [docs/MARKET-en.md](docs/MARKET-en.md) और [LICENSE](LICENSE) देखें।
