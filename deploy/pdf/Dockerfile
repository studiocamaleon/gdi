# Gotenberg 8.37.0 con Chromium de seguridad actualizado de Debian 13.
# Debian retira las revisiones anteriores. Exigir un mínimo y promover por digest.
FROM gotenberg/gotenberg@sha256:f29984bd1e226bf1b93ba90af06000afa8b315853e99d27b9aaa41b93f15c769
USER root
RUN apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get upgrade -y \
    && apt-get install -y --no-install-recommends \
       chromium \
    && rm -rf /var/lib/apt/lists/* \
    && dpkg --compare-versions "$(dpkg-query -W -f='${Version}' chromium)" ge '156.0.8078.114-1~deb13u1' \
    && chromium --version
# Sólo utilidades de consola: no modificar el helper de aislamiento de Chromium.
RUN find /usr/bin /usr/sbin /usr/local/bin -type f -perm /6000 -exec chmod a-s {} +
USER gotenberg
