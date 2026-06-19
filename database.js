/**
 * OrçaPlay - Banco de Dados de Playlists
 * Playlists atualizadas (19 itens) em ordem alfabética com seguidores exatos extraídos do Spotify.
 */

const DEFAULT_PLAYLISTS = [
  {
    id: "1",
    name: "Bom Dia Alto Astral ☀️",
    url: "https://open.spotify.com/playlist/4eZNWnFYBCyYkWClTBisYh",
    followers: 51400
  },
  {
    id: "2",
    name: "Canal Off",
    url: "https://open.spotify.com/playlist/1XzELWXV4EP5jedddSikig",
    followers: 13400
  },
  {
    id: "3",
    name: "Deboxe",
    url: "https://open.spotify.com/playlist/6g1wkc653NRpTVURZcVChJ?si=LhHPxa5dTomh6oa6m4VJpw&pi=ted7yxYAQ3ex8",
    followers: 63500
  },
  {
    id: "4",
    name: "Funk",
    url: "https://open.spotify.com/playlist/31w0CTqf23k38GluU3JIRe?si=jB5X-XAuSGGcJIB1ECXQBA&pi=lsnmPb7aRJa_V",
    followers: 71800
  },
  {
    id: "5",
    name: "Good Vibes – Nacionais e Internacionais",
    url: "https://open.spotify.com/playlist/7lxWhDkMmaQY3wZqzwIuVK",
    followers: 24800
  },
  {
    id: "6",
    name: "Japa Nk",
    url: "https://open.spotify.com/playlist/7oksyv6zBZHL8se3k4txdu?si=wdjTeSRjSaqCDelTvr4duQ&pi=EEUTuvzZQtuML",
    followers: 16100
  },
  {
    id: "7",
    name: "Jovem Pan 2026 – As Melhores",
    url: "https://open.spotify.com/playlist/2NvJdKagjXVXOvJ9bFN5oj",
    followers: 54000
  },
  {
    id: "8",
    name: "Mc Joãozinho",
    url: "https://open.spotify.com/playlist/0N5BSNBlArOtWuMCWcJfCW?si=lzxbjiIoTnmEeMm5eNJCVQ&pi=gb1bwwyAQHWzg",
    followers: 2600
  },
  {
    id: "9",
    name: "Mc Paulin",
    url: "https://open.spotify.com/playlist/3yMlNaRFbelA99qO28nUhY?si=uZLMBwmvSB2Go7Guh7VgIw&pi=3R2BrYgeTpC8t",
    followers: 13200
  },
  {
    id: "10",
    name: "Mix FM 2026 – Rádio Mix FM",
    url: "https://open.spotify.com/playlist/4pvvi24Py5olPU5uQ8UJmX",
    followers: 44600
  },
  {
    id: "11",
    name: "MPB Barzinho – As Melhores",
    url: "https://open.spotify.com/playlist/6u67VfC7voYC3PFazJixAK?si=7142c1718ee44f4c",
    followers: 373200
  },
  {
    id: "12",
    name: "MPB Calmas - As Melhores",
    url: "https://open.spotify.com/playlist/2FO3UAhXzsNG35WPaXWocE",
    followers: 32300
  },
  {
    id: "13",
    name: "Música Ambiente – As Melhores",
    url: "https://open.spotify.com/playlist/7casecckHPUYTNBQXy2v2f",
    followers: 40300
  },
  {
    id: "14",
    name: "Músicas Calmas Nacionais - As Melhores",
    url: "https://open.spotify.com/playlist/468qCyWM2tmOjupvbS4AIz",
    followers: 43200
  },
  {
    id: "15",
    name: "Pop Rock Nacional – As Melhores",
    url: "https://open.spotify.com/playlist/6Eqkon0vjpLmYOc5z3LLUq?si=df57c43c312744b7",
    followers: 159000
  },
  {
    id: "16",
    name: "Rock Nacional – As 100 Melhores",
    url: "https://open.spotify.com/playlist/19StETfvVK4stuLhqmh1aq?si=3888b75164b9451f",
    followers: 50000
  },
  {
    id: "17",
    name: "Rock Nacional – As Melhores",
    url: "https://open.spotify.com/playlist/4o7yGyruMGx41nMVm5hJS6?si=4967bc5180074f3b",
    followers: 50800
  },
  {
    id: "18",
    name: "Tuto",
    url: "https://open.spotify.com/playlist/4wKZBSpxmp01rqQaPzo90N?si=WiA_weRYTGq_c4bJuz7QFA&pi=ORISWWYrTsyS7",
    followers: 117500
  },
  {
    id: "19",
    name: "Vibe Boa – As Melhores",
    url: "https://open.spotify.com/playlist/26tQdQhDJJAt8erUWGbKz3?si=89d0a27c73ba4a9c",
    followers: 42700
  }
];
