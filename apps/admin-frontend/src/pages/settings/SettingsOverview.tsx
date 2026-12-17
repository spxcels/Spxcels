import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import {
  Button,
  Card,
  PageHeader,
} from "@/components/ui";
import { adminSettingsSections } from "@/layout/navigation";

export default function SettingsOverview() {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage administrator security and monitor the database connection used by the admin console."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {adminSettingsSections.map((item) => {
          const Icon = item.icon;

          return (
            <Card
              key={item.to}
              className="h-full"
              bodyClassName="flex flex-1 flex-col"
            >
              <div className="flex flex-1 items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Icon size={20} />
                </span>

                <div className="min-w-0">
                  <h2 className="text-base font-semibold tracking-tight text-ink">
                    {item.label}
                  </h2>

                  <p className="mt-1.5 text-sm leading-6 text-subtle">
                    {item.description}
                  </p>
                </div>
              </div>

              <div className="mt-6 border-t border-line pt-5">
                <Button
                  variant="secondary"
                  fullWidth
                  className="justify-between"
                  onClick={() => navigate(item.to)}
                  rightIcon={<ArrowRight size={15} />}
                >
                  {item.actionLabel}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
