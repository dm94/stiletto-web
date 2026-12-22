import type React from "react";
import { memo } from "react";
import { useTranslation } from "react-i18next";
import { FaDiscord, FaGlobe, FaHeart, FaRobot, FaSteam } from "react-icons/fa";

const OTHERS_LINK_CLASS =
  "btn inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium no-underline text-[var(--sand-light)] hover:text-[var(--sand-light)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tribal)]";

const Others: React.FC = () => {
  const { t } = useTranslation();
  const cookiesAccepted = localStorage.getItem("discord-iframe");

  return (
    <section aria-labelledby="home-community-title" className="mb-8">
      <h2
        id="home-community-title"
        className="lo-title text-3xl sm:text-4xl mb-2"
      >
        {t("home.community.title")}
      </h2>
      <p className="text-[var(--sand-light)]/80 max-w-[65ch] mb-6">
        {t("home.community.subtitle")}
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="flex flex-col gap-6">
          <div className="card">
            <h3 className="card-header text-2xl">{t("discord.bot")}</h3>
            <div className="card-body">
              <p className="text-[var(--sand-light)]/80 text-sm leading-relaxed mb-4">
                {t("discord.botDescription")}
              </p>
              <a
                className={OTHERS_LINK_CLASS}
                href="https://top.gg/bot/715948052979908911"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FaRobot aria-hidden="true" />
                {t("discord.goToDiscordBot")}
              </a>
            </div>
          </div>

          <div className="card">
            <h3 className="card-header text-2xl">
              {t("common.sponsoredServers")}
            </h3>
            <div className="card-body">
              <a
                href="https://discord.gg/FcecRtZ"
                target="_blank"
                rel="noopener noreferrer"
                className="block"
              >
                <img
                  className="w-full h-auto"
                  src="/img/banner-lastoasis.jpg"
                  alt="Last Oasis Banner"
                  height="100"
                  width="600"
                />
              </a>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="card">
            <h3 className="card-header text-2xl">
              {t("home.community.title")}
            </h3>
            <div className="card-body grid grid-cols-1 sm:grid-cols-2 gap-3">
              <a
                className={OTHERS_LINK_CLASS}
                href="https://store.steampowered.com/app/903950/Last_Oasis/?curator_clanid=9919055"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FaSteam aria-hidden="true" />
                {t("common.steamPage")}
              </a>
              <a
                className={OTHERS_LINK_CLASS}
                href="https://discord.gg/lastoasis"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FaDiscord aria-hidden="true" />
                {t("common.officialDiscord")}
              </a>
              <a
                className={OTHERS_LINK_CLASS}
                href="https://ko-fi.com/deeme"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FaHeart aria-hidden="true" />
                {t("common.helpKeepWebsiteRunning")}
              </a>
              <a
                className={OTHERS_LINK_CLASS}
                href="https://crowdin.com/project/stiletto"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FaGlobe aria-hidden="true" />
                {t("about.helpTranslate")}
              </a>
            </div>
          </div>

          <div className="card">
            <h3 className="card-header text-2xl">
              {t("discord.dm94DaniDiscord")}
            </h3>
            <div className="card-body">
              {cookiesAccepted && (
                <iframe
                  title="discord"
                  src="https://discord.com/widget?id=317737508064591874&theme=dark"
                  className="w-full h-[500px] mb-4"
                  sandbox="allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts"
                />
              )}
              <a
                className={OTHERS_LINK_CLASS}
                href="https://discord.deeme.dev/"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FaDiscord aria-hidden="true" />
                {t("discord.dm94DaniDiscord")}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default memo(Others);
