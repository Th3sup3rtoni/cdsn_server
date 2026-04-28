FROM node:24-alpine

RUN apk add --no-cache tzdata && \
    cp /usr/share/zoneinfo/Europe/Moscow /etc/localtime && \
    echo "Europe/Moscow" > /etc/timezone

ENV TZ=Europe/Moscow

WORKDIR /app

COPY package.json package-lock.json ./
COPY core ./core
COPY services/arduino ./services/arduino

RUN npm install --workspace=@cdsn/core --workspace=@cdsn/arduino

RUN npm run build --workspace=@cdsn/core
RUN npm run build --workspace=@cdsn/arduino

CMD ["node", "services/arduino/dist/index.js"]
