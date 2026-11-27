"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Screen, StepLabel } from "@/components/ui/Screen";
import { useFlowGuard } from "@/lib/flow";
import { formatPhone, phoneDigits, t as fill } from "@/lib/i18n/format";
import { useMessages } from "@/lib/store/locale";
import { useSession } from "@/lib/store/session";

export default function RegisterPage() {
  const ok = useFlowGuard("register");
  const m = useMessages();
  const router = useRouter();
  const saved = useSession((s) => s.candidate);
  const setCandidate = useSession((s) => s.setCandidate);

  const [name, setName] = useState(saved?.fullName ?? "");
  const [phone, setPhone] = useState(saved ? phoneDigits(saved.phone) : "");
  const [age, setAge] = useState(saved?.age ? String(saved.age) : "");
  // Errors show only after a field is left or the form is submitted.
  const [touched, setTouched] = useState({ name: false, phone: false, age: false });

  const cleanName = name.trim().replace(/\s+/g, " ");
  const errors = {
    name: cleanName.split(" ").length < 2 || cleanName.length < 5 ? m.register.errName : null,
    phone: phone.length !== 9 ? m.register.errPhone : null,
    age: age && (Number(age) < 7 || Number(age) > 99) ? m.register.errAge : null,
  };
  const valid = !errors.name && !errors.phone && !errors.age;

  function submit(e: FormEvent) {
    e.preventDefault();
    setTouched({ name: true, phone: true, age: true });
    if (!valid) return;
    setCandidate({ fullName: cleanName, phone: `+998${phone}`, ...(age ? { age: Number(age) } : {}) });
    router.push("/subjects");
  }

  if (!ok) return null;

  return (
    <Screen onBack={() => router.push("/")} backLabel={m.common.back} right={<StepLabel>{fill(m.common.step, { n: 1 })}</StepLabel>}>
      <form onSubmit={submit} noValidate className="mx-auto flex w-full max-w-xl flex-col pt-6 landscape:pt-2">
        <h1 className="text-4xl font-semibold tracking-[-0.02em]">{m.register.title}</h1>
        <p className="mt-3 text-xl text-ink-muted">{m.register.subtitle}</p>

        <div className="mt-10 flex flex-col gap-3 landscape:mt-6">
          <Field
            label={m.register.fullName}
            name="fullName"
            autoComplete="off"
            autoCapitalize="words"
            placeholder={m.register.fullNamePh}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, name: true }))}
            error={touched.name ? errors.name : null}
          />
          <Field
            label={m.register.phone}
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            value={formatPhone(phone)}
            onChange={(e) => setPhone(phoneDigits(e.target.value))}
            // Keep the caret after the fixed "+998 " prefix.
            onFocus={(e) => {
              const el = e.currentTarget;
              requestAnimationFrame(() => el.setSelectionRange(el.value.length, el.value.length));
            }}
            onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
            error={touched.phone ? errors.phone : null}
            className="font-medium tracking-wide tabular-nums"
          />
          <Field
            label={m.register.age}
            hint={`(${m.register.optional})`}
            name="age"
            inputMode="numeric"
            autoComplete="off"
            value={age}
            onChange={(e) => setAge(e.target.value.replace(/\D/g, "").slice(0, 2))}
            onBlur={() => setTouched((t) => ({ ...t, age: true }))}
            error={touched.age ? errors.age : null}
            className="max-w-40 tabular-nums"
          />
        </div>

        <Button type="submit" className="mt-6 self-stretch sm:self-start">
          {m.common.continue}
          <ArrowRight className="size-6" strokeWidth={1.75} />
        </Button>
      </form>
    </Screen>
  );
}
