#!/usr/bin/env python3
"""
Scraper officiel pour l'examen final CCNA 2 v7.0 (SRWE) sur ITExamAnswers.
Extrait toutes les questions, options, réponses, explications, thèmes officiels (Modules 1-16),
télécharge toutes les images localement et structure les questions Drag & Drop en format interactif.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

from bs4 import BeautifulSoup, Tag

SOURCE_URL = (
    "https://itexamanswers.net/"
    "ccna-2-v7-0-final-exam-answers-full-switching-routing-and-wireless-essentials.html"
)

MODULES_SRWE: dict[int, dict[str, str]] = {
    1: {"en": "Basic Device Configuration", "fr": "Configuration de base des équipements"},
    2: {"en": "Switching Concepts", "fr": "Concepts de commutation"},
    3: {"en": "VLANs", "fr": "VLANs et Trunking"},
    4: {"en": "Inter-VLAN Routing", "fr": "Routage inter-VLAN"},
    5: {"en": "STP Concepts", "fr": "Protocole Spanning Tree (STP)"},
    6: {"en": "EtherChannel", "fr": "EtherChannel"},
    7: {"en": "DHCPv4", "fr": "DHCPv4"},
    8: {"en": "SLAAC and DHCPv6", "fr": "SLAAC et DHCPv6"},
    9: {"en": "FHRP Concepts", "fr": "Redondance FHRP / HSRP"},
    10: {"en": "LAN Security Concepts", "fr": "Concepts de sécurité LAN"},
    11: {"en": "Switch Security Configuration", "fr": "Sécurité des commutateurs"},
    12: {"en": "WLAN Concepts", "fr": "Concepts WLAN (Wi-Fi)"},
    13: {"en": "WLAN Configuration", "fr": "Configuration WLAN"},
    14: {"en": "Routing Concepts", "fr": "Concepts de routage"},
    15: {"en": "IP Static Routing", "fr": "Routage statique IP"},
    16: {"en": "Troubleshoot Static and Default Routes", "fr": "Dépannage des routes statiques"},
}

# Définitions interactives exactes des 8 questions Match / Drag & Drop du CCNA 2 Final Exam
# (Vérifiées directement d'après les captures officielles Cisco / ITExamAnswers)
DRAG_DROP_SPECS: dict[int, dict[str, Any]] = {
    10: {
        "mode": "group",
        "items": [
            "appropriate for high performance computing applications",
            "error checking before forwarding",
            "forwarding process can begin after receiving the destination address",
            "forwarding process only begins after receiving the entire frame",
            "may forward invalid frames",
            "only forwards valid frames",
        ],
        "targets": [
            {
                "id": "t1",
                "label": "cut-through",
                "capacity": 3,
                "expected": [
                    "appropriate for high performance computing applications",
                    "forwarding process can begin after receiving the destination address",
                    "may forward invalid frames",
                ],
            },
            {
                "id": "t2",
                "label": "store-and-forward",
                "capacity": 3,
                "expected": [
                    "error checking before forwarding",
                    "forwarding process only begins after receiving the entire frame",
                    "only forwards valid frames",
                ],
            },
        ],
    },
    13: {
        "mode": "match",
        "items": [
            "disabled",
            "Layer 1 problem",
            "Layer 2 problem",
            "operational",
        ],
        "targets": [
            {"id": "t1", "label": "administratively down", "capacity": 1, "expected": ["disabled"]},
            {"id": "t2", "label": "down/down", "capacity": 1, "expected": ["Layer 1 problem"]},
            {"id": "t3", "label": "up/disabled", "capacity": 1, "expected": []},
            {"id": "t4", "label": "up/down", "capacity": 1, "expected": ["Layer 2 problem"]},
            {"id": "t5", "label": "up/up", "capacity": 1, "expected": ["operational"]},
        ],
    },
    16: {
        "mode": "match",
        "items": [
            "default VLAN",
            "management VLAN",
            "data VLANs",
            "native VLAN",
        ],
        "targets": [
            {
                "id": "t1",
                "label": "configured to carry user generated traffic",
                "capacity": 1,
                "expected": ["data VLANs"],
            },
            {
                "id": "t2",
                "label": "all switch ports are assigned to this VLAN after initial bootup of the switch",
                "capacity": 1,
                "expected": ["default VLAN"],
            },
            {
                "id": "t3",
                "label": "carries untagged traffic",
                "capacity": 1,
                "expected": ["native VLAN"],
            },
            {
                "id": "t4",
                "label": "an IP address and subnet mask are assigned to this VLAN, allowing the switch to be accessed by HTTP, Telnet, SSH, or SNMP",
                "capacity": 1,
                "expected": ["management VLAN"],
            },
            {
                "id": "t5",
                "label": "only accessible by the network administrator",
                "capacity": 1,
                "expected": [],
            },
        ],
    },
    43: {
        "mode": "match",
        "items": ["step 1", "step 2", "step 3", "step 4", "step 5", "step 6"],
        "targets": [
            {"id": "t1", "label": "perform low-level CPU initialization", "capacity": 1, "expected": ["step 3"]},
            {"id": "t2", "label": "enter global configuration mode", "capacity": 1, "expected": []},
            {"id": "t3", "label": "execute POST", "capacity": 1, "expected": ["step 1"]},
            {"id": "t4", "label": "flash file system initialization", "capacity": 1, "expected": ["step 4"]},
            {"id": "t5", "label": "load the boot loader from ROM", "capacity": 1, "expected": ["step 2"]},
            {"id": "t6", "label": "load the IOS", "capacity": 1, "expected": ["step 5"]},
            {"id": "t7", "label": "transfer switch control to the IOS", "capacity": 1, "expected": ["step 6"]},
        ],
    },
    93: {
        "mode": "match",
        "items": ["DHCPDISCOVER", "DHCPOFFER", "DHCPREQUEST", "DHCPACK", "DHCPNAK"],
        "targets": [
            {
                "id": "t1",
                "label": "A message that is used to locate any available DHCP server on a network",
                "capacity": 1,
                "expected": ["DHCPDISCOVER"],
            },
            {
                "id": "t2",
                "label": "A message that is used to suggest a lease to a client",
                "capacity": 1,
                "expected": ["DHCPOFFER"],
            },
            {
                "id": "t3",
                "label": "A message that is used to identify the explicit server and lease offer to accept",
                "capacity": 1,
                "expected": ["DHCPREQUEST"],
            },
            {
                "id": "t4",
                "label": "A message that is used to acknowledge that the lease is successful",
                "capacity": 1,
                "expected": ["DHCPACK"],
            },
        ],
    },
    97: {
        "mode": "match",
        "items": ["DHCPACK", "DHCPREQUEST", "DHCPNACK", "DHCPDISCOVER", "DHCPOFFER"],
        "targets": [
            {
                "id": "t1",
                "label": "a client initiating a message to find a DHCP server",
                "capacity": 1,
                "expected": ["DHCPDISCOVER"],
            },
            {
                "id": "t2",
                "label": "a DHCP server responding to the initial request by a client",
                "capacity": 1,
                "expected": ["DHCPOFFER"],
            },
            {
                "id": "t3",
                "label": "the client accepting the IP address provided by the DHCP server",
                "capacity": 1,
                "expected": ["DHCPREQUEST"],
            },
            {
                "id": "t4",
                "label": "the DHCP server confirming that the address lease has been accepted",
                "capacity": 1,
                "expected": ["DHCPACK"],
            },
        ],
    },
    108: {
        "mode": "match",
        "items": ["Step 1", "Step 2", "Step 3", "Step 4"],
        "targets": [
            {"id": "t1", "label": "DHCPACK", "capacity": 1, "expected": ["Step 4"]},
            {"id": "t2", "label": "DHCPREQUEST", "capacity": 1, "expected": ["Step 3"]},
            {"id": "t3", "label": "DHCPDISCOVER", "capacity": 1, "expected": ["Step 1"]},
            {"id": "t4", "label": "DHCPREPLY", "capacity": 1, "expected": []},
            {"id": "t5", "label": "DHCPINFORMATION-REQUEST", "capacity": 1, "expected": []},
            {"id": "t6", "label": "DHCPOFFER", "capacity": 1, "expected": ["Step 2"]},
        ],
    },
    116: {
        "mode": "match",
        "items": ["Step 1", "Step 2", "Step 3"],
        "targets": [
            {
                "id": "t1",
                "label": "The standby router assumes the role of the forwarding router using both the IP and MAC addresses of the virtual router.",
                "capacity": 1,
                "expected": ["Step 3"],
            },
            {
                "id": "t2",
                "label": "The standby router stops seeing hello messages from the forwarding router.",
                "capacity": 1,
                "expected": ["Step 2"],
            },
            {
                "id": "t3",
                "label": "The forwarding router fails.",
                "capacity": 1,
                "expected": ["Step 1"],
            },
            {
                "id": "t4",
                "label": "The host initiates an ARP request for the MAC address of the new forwarding router.",
                "capacity": 1,
                "expected": [],
            },
        ],
    },
}


def clean_text(text: str) -> str:
    text = text.replace("\xa0", " ").replace("\u200b", "")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def fetch_html(url: str) -> str:
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
            )
        },
    )
    with urllib.request.urlopen(req, timeout=25) as resp:
        return resp.read().decode("utf-8", errors="ignore")


def download_image(url: str, dest_path: Path) -> bool:
    if dest_path.exists() and dest_path.stat().st_size > 200:
        return True
    try:
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "Mozilla/5.0", "Referer": "https://itexamanswers.net/"},
        )
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = resp.read()
        if len(data) < 100:
            return False
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        dest_path.write_bytes(data)
        return True
    except Exception as exc:
        print(f"[WARN] Impossible de télécharger {url}: {exc}", file=sys.stderr)
        return False


def is_correct_li(li: Tag) -> bool:
    classes = li.get("class") or []
    if "correct_answer" in classes:
        return True
    if li.find(class_="correct_answer"):
        return True
    if li.find(style=re.compile(r"color\s*:\s*(#?ff0000|red)", re.I)):
        return True
    if li.find(["strong", "b"]):
        return True
    return False


def extract_images_from_block(block: list[Tag], qnum: int, images_dir: Path, is_drag_drop: bool) -> tuple[list[str], str | None]:
    exhibit_imgs: list[str] = []
    ref_img: str | None = None
    seen_urls: set[str] = set()
    img_idx = 0

    for node in block:
        # Ignore images inside ads or unrelated divs if any
        for img in node.find_all("img"):
            url = (img.get("data-src") or img.get("src") or "").strip()
            if not url or not url.startswith("http"):
                continue
            if "data:image" in url or url in seen_urls:
                continue
            parsed = urllib.parse.urlparse(url)
            fname_lower = Path(parsed.path).name.lower()
            if any(skip in fname_lower for skip in ["logo", "avatar", "banner", "gravatar"]):
                continue
            seen_urls.add(url)
            ext = Path(parsed.path).suffix.lower()
            if ext not in {".png", ".jpg", ".jpeg", ".webp", ".gif"}:
                ext = ".png"
            img_idx += 1
            prefix = "ref_q" if is_drag_drop else "q"
            filename = f"{prefix}{qnum}_{img_idx}{ext}"
            dest = images_dir / filename
            if download_image(url, dest):
                web_path = f"/images/questions/{filename}"
                if is_drag_drop:
                    if ref_img is None:
                        ref_img = web_path
                else:
                    exhibit_imgs.append(web_path)

    return exhibit_imgs, ref_img


def extract_explanation_and_topic(block: list[Tag]) -> tuple[str, int, str]:
    expl_parts: list[str] = []
    topic_str = ""
    module_num = 0

    for node in block:
        classes = node.get("class") or []
        if node.name == "div" and "message_box" in classes:
            raw_text = clean_text(node.get_text("\n", strip=True))
            # Remove "Explanation:" prefix
            raw_text = re.sub(r"^Explanation\s*:\s*", "", raw_text, flags=re.I).strip()
            m_topic = re.search(r"Topic\s+(\d+(?:\.\d+)*)", raw_text, re.I)
            if m_topic:
                topic_str = m_topic.group(1)
                module_num = int(topic_str.split(".")[0])
                raw_text = re.sub(r"Topic\s+\d+(?:\.\d+)*\s*", "", raw_text, count=1, flags=re.I).strip()
            # Strip trailing "Reference: ..." links if they only point back to ITExamAnswers
            raw_text = re.sub(r"\n*Reference\s*:.*$", "", raw_text, flags=re.I | re.S).strip()
            if raw_text:
                expl_parts.append(raw_text)

    explanation = clean_text("\n\n".join(expl_parts))
    if module_num not in MODULES_SRWE:
        module_num = 1
    return explanation, module_num, topic_str


def parse_questions(html: str, images_dir: Path, translations: dict[str, dict[str, str]]) -> list[dict[str, Any]]:
    soup = BeautifulSoup(html, "lxml")
    content = soup.find("div", class_="thecontent")
    if not content:
        raise RuntimeError("Impossible de trouver div.thecontent dans le HTML source.")

    children = [c for c in content.children if isinstance(c, Tag)]

    q_starts: list[tuple[int, int]] = []
    for i, node in enumerate(children):
        if node.name == "p":
            txt = clean_text(node.get_text(" ", strip=True))
            m = re.match(r"^(\d+)\.\s+(.+)", txt)
            if m:
                q_starts.append((i, int(m.group(1))))

    questions: list[dict[str, Any]] = []
    for idx, (start_i, qnum) in enumerate(q_starts):
        end_i = q_starts[idx + 1][0] if idx + 1 < len(q_starts) else len(children)
        block = children[start_i:end_i]

        # Question stem from initial <p>
        p0 = block[0]
        raw_q = clean_text(p0.get_text("\n", strip=True))
        raw_q = re.sub(r"^\d+\.\s*", "", raw_q)
        raw_q = re.sub(r"\n*Case\s+\d+\s*(?:\(NEW\))?\s*:\s*$", "", raw_q, flags=re.I).strip()

        # Check for additional stem paragraphs before the first <ul> or message_box
        extra_stem: list[str] = []
        for node in block[1:]:
            if node.name in {"ul", "table"}:
                break
            classes = node.get("class") or []
            if node.name == "div" and "message_box" in classes:
                break
            if node.name == "pre":
                code_txt = node.get_text("\n").strip()
                if code_txt:
                    extra_stem.append(f"```\n{code_txt}\n```")
            elif node.name == "p":
                t = clean_text(node.get_text(" ", strip=True))
                if t and not re.match(r"^Case\s+\d+", t, re.I) and "CCNA 2 v7" not in t:
                    extra_stem.append(t)

        full_question = raw_q if not extra_stem else raw_q + "\n\n" + "\n".join(extra_stem)

        is_drag_drop = qnum in DRAG_DROP_SPECS
        images, ref_image = extract_images_from_block(block, qnum, images_dir, is_drag_drop)
        explanation, module_num, topic_str = extract_explanation_and_topic(block)

        # Fix Q93 explanation clarity if needed (ITExamAnswers had a swapped caption in Q93)
        if qnum == 93:
            explanation = (
                "DHCPv4 uses four primary messages (DORA): "
                "DHCPDISCOVER locates any available DHCP server on the network; "
                "DHCPOFFER suggests an IP lease to the client; "
                "DHCPREQUEST identifies the explicit server and lease offer the client accepts; "
                "DHCPACK acknowledges and finalizes the lease. "
                "DHCPNAK is sent only when a requested lease is invalid or cannot be granted."
            )

        mod_meta = MODULES_SRWE[module_num]
        qid = f"q{qnum}"
        tr = translations.get(qid, {})

        q_obj: dict[str, Any] = {
            "id": qid,
            "number": qnum,
            "moduleNumber": module_num,
            "moduleNameEn": mod_meta["en"],
            "moduleNameFr": mod_meta["fr"],
            "topic": topic_str,
            "question": full_question,
            "questionFr": tr.get("questionFr", ""),
            "images": images,
            "explanation": explanation,
            "explanationFr": tr.get("explanationFr", ""),
        }

        if ref_image:
            q_obj["referenceImage"] = ref_image

        if is_drag_drop:
            q_obj["type"] = "drag_drop"
            q_obj["dragDrop"] = DRAG_DROP_SPECS[qnum]
            q_obj["expectedCount"] = sum(len(t["expected"]) for t in DRAG_DROP_SPECS[qnum]["targets"])
        else:
            uls = [n for n in block if n.name == "ul"]
            if not uls:
                raise RuntimeError(f"Question {qnum} sans <ul> et non déclarée dans DRAG_DROP_SPECS")
            ul = uls[0]
            options: list[dict[str, str]] = []
            correct_ids: list[str] = []
            for opt_i, li in enumerate(ul.find_all("li", recursive=False)):
                opt_text = clean_text(li.get_text(" ", strip=True))
                if not opt_text:
                    continue
                opt_id = chr(ord("a") + opt_i)
                options.append({"id": opt_id, "text": opt_text})
                if is_correct_li(li):
                    correct_ids.append(opt_id)

            if not options or not correct_ids:
                raise RuntimeError(f"Question {qnum} invalide: options={len(options)}, correct={len(correct_ids)}")

            q_obj["type"] = "multiple" if len(correct_ids) > 1 else "single"
            q_obj["options"] = options
            q_obj["correctOptionIds"] = correct_ids
            q_obj["expectedCount"] = len(correct_ids)

        questions.append(q_obj)

    return questions


def main() -> None:
    parser = argparse.ArgumentParser(description="Scraper CCNA 2 v7.0 Final Exam (ITExamAnswers)")
    parser.add_argument("--html", type=str, default=None, help="Fichier HTML local optionnel")
    parser.add_argument("--url", type=str, default=SOURCE_URL, help="URL ITExamAnswers")
    args = parser.parse_args()

    root = Path(__file__).resolve().parent.parent
    images_dir = root / "client" / "public" / "images" / "questions"
    output_json = root / "server" / "data" / "ccna2_questions.json"
    translations_file = root / "scripts" / "translations_fr.json"

    translations: dict[str, dict[str, str]] = {}
    if translations_file.exists():
        translations = json.loads(translations_file.read_text(encoding="utf-8"))

    if args.html:
        print(f"Lecture du HTML local: {args.html}")
        html = Path(args.html).read_text(encoding="utf-8", errors="ignore")
    else:
        print(f"Téléchargement depuis {args.url} ...")
        html = fetch_html(args.url)

    questions = parse_questions(html, images_dir, translations)

    payload = {
        "course": "CCNA 2 v7.0 — Switching, Routing, and Wireless Essentials (SRWE)",
        "exam": "Final Exam (ITExamAnswers)",
        "sourceUrl": args.url,
        "totalQuestions": len(questions),
        "modules": [
            {
                "number": num,
                "nameEn": meta["en"],
                "nameFr": meta["fr"],
                "count": sum(1 for q in questions if q["moduleNumber"] == num),
            }
            for num, meta in sorted(MODULES_SRWE.items())
        ],
        "questions": questions,
    }

    output_json.parent.mkdir(parents=True, exist_ok=True)
    output_json.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    # Résumé de contrôle
    single_c = sum(1 for q in questions if q["type"] == "single")
    multi_c = sum(1 for q in questions if q["type"] == "multiple")
    dd_c = sum(1 for q in questions if q["type"] == "drag_drop")
    img_q = sum(1 for q in questions if q["images"])
    print(f"OK ! {len(questions)} questions extraites dans {output_json}")
    print(f"  - Choix unique   : {single_c}")
    print(f"  - Choix multiple : {multi_c}")
    print(f"  - Drag & Drop    : {dd_c}")
    print(f"  - Avec schémas   : {img_q}")
    print("Répartition par module :")
    for m in payload["modules"]:
        if m["count"] > 0:
            print(f"  Module {m['number']:2d} ({m['nameFr']}): {m['count']}")


if __name__ == "__main__":
    main()
