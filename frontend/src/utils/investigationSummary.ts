import type { FullAnalysisResponse } from "../types/api";

export interface GuidanceItem {
  title: string;
  description: string;
  iconKey:
    | "shield"
    | "phone"
    | "globe"
    | "file"
    | "flag"
    | "lock"
    | "link"
    | "creditCard"
    | "download"
    | "userX";
}

export interface ThreatNarrative {
  scamTypeHeadline: string;
  isConclusiveCategory: boolean;
  scammerGoal: string;
  howItWorks: string;
  detectedEvidence: string[];
  possibleIndicators: string[];
  unknownInfo: string[];
  classificationReasoning: string;
  whatToDo: GuidanceItem[];
  whatToAvoid: GuidanceItem[];
}

export function buildThreatNarrative(report: FullAnalysisResponse): ThreatNarrative {
  const msg = (report.original_message || "").trim();
  const lower = msg.toLowerCase();

  const psych = report.psychology ?? {};
  const intel = report.intelligence ?? {};
  const kc = report.kill_chain ?? {};
  const ver = report.verification ?? {};
  const threat = report.threat_assessment ?? {};

  const riskLevel = threat.risk_level ?? "INSUFFICIENT EVIDENCE";
  const spans = psych.manipulation_spans ?? [];
  const matches = intel.matches ?? [];
  const topMatch = matches[0];
  const hasMatch = Boolean(intel.has_meaningful_match && topMatch);

  const stages = kc.stages ?? [];
  const detectedStages = stages.filter((s) => s.status === "DETECTED");
  const possibleStages = stages.filter((s) => s.status === "POSSIBLE");
  const unknownStages = stages.filter((s) => s.status === "UNKNOWN");

  const urls = ver.indicators?.urls ?? [];
  const domains = ver.indicators?.domains ?? [];
  const phones = ver.indicators?.phone_numbers ?? [];
  const emails = ver.indicators?.email_addresses ?? [];
  const findings = ver.findings ?? [];

  // 1. Detected Evidence vs Possible Indicators vs Unknown Info
  const detectedEvidence: string[] = [];
  for (const span of spans) {
    detectedEvidence.push(
      `Psychological tactic (${span.category}): "${span.text}"`
    );
  }
  for (const stage of detectedStages) {
    if (stage.evidence?.length) {
      detectedEvidence.push(
        `Kill-chain ${stage.stage} (DETECTED): ${stage.evidence.map((e) => `"${e}"`).join(", ")}`
      );
    }
  }
  for (const finding of findings) {
    if (finding.severity === "high" || finding.severity === "medium") {
      detectedEvidence.push(`Technical indicator (${finding.indicator}): ${finding.detail}`);
    }
  }

  const possibleIndicators: string[] = [];
  for (const stage of possibleStages) {
    if (stage.evidence?.length) {
      possibleIndicators.push(
        `Possible ${stage.stage}: ${stage.evidence.map((e) => `"${e}"`).join(", ")} — ${stage.explanation}`
      );
    }
  }
  if (hasMatch && topMatch) {
    possibleIndicators.push(
      `Lexical similarity (${Math.round(topMatch.similarity_score * 100)}%) to "${topMatch.title}" (${topMatch.category}) — resemblance only, not standalone proof.`
    );
  }
  if (ver.overall_status === "POTENTIALLY_SUSPICIOUS") {
    for (const finding of findings.filter((f) => f.severity === "low")) {
      possibleIndicators.push(`Unverified contact/domain (${finding.indicator}): ${finding.detail}`);
    }
  }

  const unknownInfo: string[] = [];
  if (ver.overall_status === "UNABLE_TO_VERIFY") {
    unknownInfo.push(
      "No URLs, domains, phone numbers, or email addresses were present to verify technically."
    );
  }
  if (ver.limitations?.length) {
    for (const lim of ver.limitations) {
      if (lim.toLowerCase().includes("live reputation")) {
        unknownInfo.push(lim);
      }
    }
  }
  for (const u of unknownStages) {
    unknownInfo.push(`Kill-chain stage "${u.stage}" could not be evaluated due to missing input.`);
  }
  if (threat.uncertainties?.length) {
    for (const unc of threat.uncertainties) {
      if (
        !unknownInfo.some((existing) => existing === unc) &&
        (unc.toLowerCase().includes("missing") ||
          unc.toLowerCase().includes("unavailable") ||
          unc.toLowerCase().includes("conflicting") ||
          unc.toLowerCase().includes("not treated as confirmed"))
      ) {
        unknownInfo.push(unc);
      }
    }
  }

  // 2. Scam Type, Goal & Typical Mechanism
  let scamTypeHeadline = "Scam category could not be conclusively identified.";
  let isConclusiveCategory = false;
  let scammerGoal = "Unable to determine a specific attacker objective from the available text.";
  let howItWorks =
    "Insufficient pattern evidence was found to map this communication to a specific scam playbook.";

  if (riskLevel === "LOW RISK") {
    if (threat.is_routine_transaction) {
      scamTypeHeadline = "Routine Transaction Notification";
      scammerGoal = "No coercive, credential-harvesting, or financial exploitation objective was detected.";
      howItWorks =
        "This message matches a routine transaction or balance confirmation pattern without threats, KYC demands, OTP requests, or suspicious links.";
    } else {
      scamTypeHeadline = "No scam pattern identified — message appears routine.";
      scammerGoal = "No coercive, credential-harvesting, or financial exploitation objective was detected.";
      howItWorks =
        "Informational messages typically confirm past activity without demanding urgent payments, clicking unverified links, or sharing secret codes.";
    }
  } else if (hasMatch && topMatch) {
    scamTypeHeadline = `Suspected ${topMatch.category} (${topMatch.title})`;
    isConclusiveCategory = true;

    const catLower = topMatch.category.toLowerCase();
    if (catLower.includes("kyc") || catLower.includes("suspension")) {
      scammerGoal =
        "Induce panic about account loss so the target submits KYC/identity details or follows fraudulent verification steps.";
      howItWorks =
        "Attackers send urgent account-block warnings impersonating service notifications to push victims into acting before checking their official app.";
    } else if (catLower.includes("electricity")) {
      scammerGoal =
        "Trigger same-night panic about power disconnection to pressure the target into making an immediate payment or calling an attacker.";
      howItWorks =
        "Messages warn of imminent meter cutoff and demand urgent payment outside official utility portals.";
    } else if (catLower.includes("lottery") || catLower.includes("loan") || catLower.includes("subsidy")) {
      scammerGoal =
        "Exploit excitement over unexpected money or benefits to extract advance processing fees or personal banking details.";
      howItWorks =
        "Scammers promise an unearned prize, grant, or easy loan and then ask for upfront fees, taxes, or sensitive details before release.";
    } else if (catLower.includes("parcel")) {
      scammerGoal =
        "Use delivery anxiety to persuade the target to pay a small fake redelivery fee or enter payment card details.";
      howItWorks =
        "Messages claim a package is held or failed and direct victims toward small fee requests that steal funds or card data.";
    } else if (catLower.includes("phishing")) {
      scammerGoal =
        "Lure the recipient onto a deceptive or shortened link to capture login credentials or card details.";
      howItWorks =
        "Urgent security alerts embed lookalike or shortened URLs leading to spoofed sign-in portals.";
    } else {
      scammerGoal =
        "Influence the recipient into taking hasty action—such as clicking links, sharing sensitive information, or sending money.";
      howItWorks = topMatch.explanation;
    }
  } else {
    // Non-low-risk without meaningful TF-IDF category match
    scamTypeHeadline = "Scam category could not be conclusively identified.";
    if (possibleStages.some((s) => s.stage === "Credential Theft") || detectedStages.some((s) => s.stage === "Credential Theft")) {
      scammerGoal =
        "The message contains prompts that may attempt to gather personal or verification information without matching a known template.";
      howItWorks =
        "Unverified senders sometimes start with vague verification or support requests before asking for sensitive details in follow-up replies.";
    } else if (detectedStages.some((s) => s.stage === "Financial Exploitation")) {
      scammerGoal = "The message attempts to prompt a direct payment or fee transfer.";
      howItWorks =
        "Unsolicited payment requests rely on urgency or authority claims to obtain funds before independent verification.";
    }
  }

  const classificationReasoning =
    threat.summary ||
    "Classification was determined by weighing detected manipulation, kill-chain evidence, technical findings, and uncertainties.";

  // 3. Context-Aware "What You Should Do"
  const whatToDo: GuidanceItem[] = [];
  const hasBankContext =
    /\b(bank|kyc|account|card|upi|transaction|netbanking|debit|credit)\b/i.test(lower) ||
    (hasMatch && /bank|upi|loan/i.test(topMatch.category));
  const hasUtilityContext =
    /\b(electricity|power|meter|bill|utility)\b/i.test(lower) ||
    (hasMatch && /electricity/i.test(topMatch.category));
  const hasParcelContext =
    /\b(parcel|courier|delivery|package|shipment)\b/i.test(lower) ||
    (hasMatch && /parcel/i.test(topMatch.category));

  if (riskLevel === "LOW RISK") {
    if (hasBankContext) {
      whatToDo.push({
        title: "Verify in your official banking app if unexpected",
        description:
          "If you do not recognize this transaction, open your official banking app or statement directly to confirm.",
        iconKey: "shield",
      });
    } else {
      whatToDo.push({
        title: "Confirm through official channels if unexpected",
        description:
          "Even routine notices can be double-checked inside the official service app or portal.",
        iconKey: "shield",
      });
    }
    whatToDo.push({
      title: "Keep official account alerts enabled",
      description:
        "Genuine transaction notifications help you spot unauthorized activity early.",
      iconKey: "file",
    });
  } else {
    if (urls.length > 0 || domains.length > 0) {
      whatToDo.push({
        title: "Visit the official website manually",
        description:
          "Instead of following links in the message, type the official domain yourself or use the official mobile app.",
        iconKey: "globe",
      });
    }

    if (hasBankContext) {
      whatToDo.push({
        title: "Check directly through your bank's official app or card helpline",
        description:
          "Use your official banking application or the verified helpline printed on the back of your card to check account or KYC status.",
        iconKey: "shield",
      });
    } else if (hasUtilityContext) {
      whatToDo.push({
        title: "Verify your bill on the official electricity provider portal",
        description:
          "Log in to your utility provider's official website or municipal app to confirm whether any balance is actually due.",
        iconKey: "globe",
      });
    } else if (hasParcelContext) {
      whatToDo.push({
        title: "Track the shipment on the official merchant or courier page",
        description:
          "Check your order history or enter your tracking ID directly on the courier's verified website.",
        iconKey: "globe",
      });
    } else {
      whatToDo.push({
        title: "Verify via an independently obtained official contact",
        description:
          "Look up the organization's official website or verified directory number yourself before responding.",
        iconKey: "phone",
      });
    }

    if (phones.length > 0 || emails.length > 0) {
      whatToDo.push({
        title: "Independently confirm the sender's contact details",
        description:
          "Do not trust the phone number or email address embedded in the message without matching it against an official source.",
        iconKey: "phone",
      });
    }

    whatToDo.push({
      title: "Preserve the suspicious message as evidence",
      description:
        "Keep a screenshot or copy of the message and sender details in case you need to report an attempted scam.",
      iconKey: "file",
    });

    if (riskLevel === "HIGH RISK") {
      whatToDo.push({
        title: "Report the communication if warranted",
        description:
          "Report phishing or scam attempts through your national cybercrime portal or your messaging/telecom provider's spam reporting tool.",
        iconKey: "flag",
      });
    }
  }

  // 4. Context-Aware "What You Should Avoid"
  const whatToAvoid: GuidanceItem[] = [];
  const hasCredSignal =
    detectedStages.some((s) => s.stage === "Credential Theft") ||
    possibleStages.some((s) => s.stage === "Credential Theft") ||
    /\b(otp|pin|cvv|password|kyc|aadhaar|pan|details|address|login|sign\s*in)\b/i.test(lower);
  const hasPaymentSignal =
    detectedStages.some((s) => s.stage === "Financial Exploitation") ||
    /\b(pay|fee|transfer|deposit|upi|qr|prize|lottery)\b/i.test(lower);
  const hasAppSignal = /\b(apk|anydesk|teamviewer|download|install)\b/i.test(lower);

  if (riskLevel === "LOW RISK") {
    whatToAvoid.push({
      title: "Do not share PINs, OTPs, or passwords if someone follows up",
      description:
        "Routine confirmation alerts never require you to reply with secret authentication codes.",
      iconKey: "lock",
    });
    whatToAvoid.push({
      title: "Do not call unverified customer-care numbers from web searches",
      description:
        "If you ever follow up on a transaction, use only the number inside your official app or on your card.",
      iconKey: "phone",
    });
  } else {
    if (urls.length > 0) {
      whatToAvoid.push({
        title: "Do not click suspicious links or enter credentials there",
        description: `Unverified or shortened links (${urls[0]}) can lead to spoofed login or payment portals.`,
        iconKey: "link",
      });
    }

    if (hasCredSignal) {
      whatToAvoid.push({
        title: "Do not share OTPs, passwords, PINs, CVVs, or identity documents",
        description:
          "Legitimate organizations do not ask for secret authentication codes or sensitive KYC uploads via unsolicited messages.",
        iconKey: "lock",
      });
    }

    if (hasPaymentSignal) {
      whatToAvoid.push({
        title: "Do not pay fees or transfer money to unverified recipients",
        description:
          "Avoid paying processing, delivery, or urgent clearance demands before confirming through an official portal.",
        iconKey: "creditCard",
      });
    }

    if (hasAppSignal) {
      whatToAvoid.push({
        title: "Do not install unknown APKs or remote-access tools",
        description:
          "Applications like AnyDesk, TeamViewer, or sideloaded APKs allow attackers to observe or control your device.",
        iconKey: "download",
      });
    }

    if (whatToAvoid.length === 0) {
      whatToAvoid.push({
        title: "Do not act under manufactured urgency or share personal information",
        description:
          "Avoid replying with personal details or taking irreversible actions until the sender is independently verified.",
        iconKey: "userX",
      });
    }
  }

  return {
    scamTypeHeadline,
    isConclusiveCategory,
    scammerGoal,
    howItWorks,
    detectedEvidence,
    possibleIndicators,
    unknownInfo,
    classificationReasoning,
    whatToDo: whatToDo.slice(0, 4),
    whatToAvoid: whatToAvoid.slice(0, 4),
  };
}
