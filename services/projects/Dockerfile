FROM node:24-alpine

RUN apk add --no-cache tzdata && \
    cp /usr/share/zoneinfo/Europe/Moscow /etc/localtime && \
    echo "Europe/Moscow" > /etc/timezone

ENV TZ=Europe/Moscow

WORKDIR /app

COPY package.json package-lock.json ./
COPY core ./core
COPY services/projects ./services/projects

RUN npm install --workspace=@cdsn/core --workspace=@cdsn/projects

RUN npm run build --workspace=@cdsn/core
RUN npm run build --workspace=@cdsn/projects

CMD ["node", "services/projects/dist/index.js"]
