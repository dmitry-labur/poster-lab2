"use client";

import { useState } from "react";
import Web3 from "web3";

declare global {
  interface Window {
    ethereum?: any;
  }
}

const SEPOLIA_CHAIN_ID = 11155111;
const CONTRACT_ADDRESS = "0x164CF687bE3dFA341Be37614ce5F808c31A05A6a";

const CONTRACT_ABI = [
  {
    anonymous: false,
    inputs: [
      {
        indexed: true,
        internalType: "address",
        name: "user",
        type: "address",
      },
      {
        indexed: false,
        internalType: "string",
        name: "content",
        type: "string",
      },
      {
        indexed: false,
        internalType: "string",
        name: "tag",
        type: "string",
      },
    ],
    name: "NewPost",
    type: "event",
  },
  {
    inputs: [
      {
        internalType: "string",
        name: "content",
        type: "string",
      },
      {
        internalType: "string",
        name: "tag",
        type: "string",
      },
    ],
    name: "post",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
];

type Post = {
  user: string;
  content: string;
  tag: string;
};

export default function Home() {
  const [web3, setWeb3] = useState<any>(undefined);
  const [contract, setContract] = useState<any>(undefined);
  const [userAddress, setUserAddress] = useState<string | undefined>(undefined);
  const [content, setContent] = useState("");
  const [tag, setTag] = useState("");
  const [message, setMessage] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [filterTag, setFilterTag] = useState("");

  const handleConnect = async () => {
    try {
      if (!window.ethereum) {
        setMessage("MetaMask не установлен");
        return;
      }
      const chainId = await window.ethereum.request({
        method: "eth_chainId",
      });
      if (Number(chainId) !== SEPOLIA_CHAIN_ID) {
        setMessage("Переключите MetaMask на сеть Sepolia");
        return;
      }
      const web3 = new Web3(window.ethereum);
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      const contract = new web3.eth.Contract(
        CONTRACT_ABI as any,
        CONTRACT_ADDRESS
      );
      setUserAddress(accounts[0]);
      setWeb3(web3);
      setContract(contract);
      setMessage("Кошелек подключен к Sepolia");
    } catch (error) {
      console.error("Connect error:", error);
      setMessage("Ошибка подключения кошелька");
    }
  };

  const handlePost = async () => {
    if (!window.ethereum) {
      setMessage("MetaMask не установлен");
      return;
    }
    if (!contract || !userAddress) {
      setMessage("Сначала подключите MetaMask");
      return;
    }
    if (!content.trim() || !tag.trim()) {
      setMessage("Заполните текст и тег");
      return;
    }
    try {
      const chainId = await window.ethereum.request({
        method: "eth_chainId",
      });
      if (Number(chainId) != SEPOLIA_CHAIN_ID) {
        setMessage("Переключите MetaMask на сеть Sepolia");
        return;
      }
      setMessage("Ожидание подтверждения транзакции...");
      await contract.methods.post(content, tag).send({
        from: userAddress,
      });
      setMessage("Публикация успешно отправлена!");
      setContent("");
      setTag("");
      await handleLoadPosts();
    } catch (error) {
      console.error("Transaction error:", error);
      setMessage("Транзакция отменена или произошла ошибка");
    }
  };

  const handleLoadPosts = async () => {
    try {
      if (!contract || !web3) {
        setMessage("Сначала подключите MetaMask");
        return;
      }
      setMessage("Загрузка публикаций...");
      const latest = Number(await web3.eth.getBlockNumber());
      const batchSize = 9999;
      const lookback = 50000;
      let startBlock = Math.max(0, latest - lookback);
      const allEvents: any[] = [];

      while (startBlock <= latest) {
        const endBlock = Math.min(startBlock + batchSize - 1, latest);
        const events = await contract.getPastEvents("NewPost", {
          fromBlock: startBlock,
          toBlock: endBlock,
        });
        allEvents.push(...events);
        startBlock = endBlock + 1;
      }

      const loadedPosts: Post[] = allEvents.map((event: any) => ({
        user: event.returnValues.user,
        content: event.returnValues.content,
        tag: event.returnValues.tag,
      }));

      setPosts(loadedPosts);
      setMessage(`Загружено публикаций: ${loadedPosts.length}`);
    } catch (error) {
      console.error("Load posts error:", error);
      setMessage("Ошибка загрузки публикаций");
    }
  };

  const filteredPosts = filterTag.trim()
    ? posts.filter(
        (post) => post.tag.toLowerCase() === filterTag.trim().toLowerCase()
      )
    : posts;

  return (
    <div className="min-h-screen bg-zinc-950 text-white">
      {/* Шапка: заголовок и Connect по центру сверху */}
      <header className="flex flex-col items-center gap-3 border-b border-white/10 px-6 py-8">
        <h1 className="text-3xl font-bold tracking-tight">Poster</h1>
        <button
          onClick={handleConnect}
          className="rounded-lg bg-blue-600 px-6 py-2 font-medium text-white transition hover:bg-blue-500 active:scale-95"
        >
          Connect
        </button>
        {userAddress && (
          <p className="break-all text-sm text-zinc-400">{userAddress}</p>
        )}
      </header>

      {/* Основная зона: слева Post, справа Load posts и фильтр */}
      <main className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-6 px-6 py-8 md:grid-cols-2">
        {/* Левая колонка — публикация */}
        <section className="rounded-xl border border-white/10 bg-white/5 p-5">
          <h2 className="mb-4 text-lg font-semibold">Новая публикация</h2>
          <div className="flex flex-col gap-3">
            <input
              type="text"
              placeholder="Введите текст публикации"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="rounded border border-white/20 bg-zinc-900 p-2 text-white placeholder-zinc-500 outline-none focus:border-blue-500"
            />
            <input
              type="text"
              placeholder="Введите тег"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              className="rounded border border-white/20 bg-zinc-900 p-2 text-white placeholder-zinc-500 outline-none focus:border-blue-500"
            />
            <button
              onClick={handlePost}
              className="mt-1 rounded-lg bg-green-600 px-4 py-2 font-medium text-white transition hover:bg-green-500 active:scale-95"
            >
              Post
            </button>
          </div>
        </section>

        {/* Правая колонка — загрузка и фильтр */}
        <section className="rounded-xl border border-white/10 bg-white/5 p-5">
          <h2 className="mb-4 text-lg font-semibold">Публикации</h2>
          <div className="flex flex-col gap-3">
            <button
              onClick={handleLoadPosts}
              className="rounded-lg bg-purple-600 px-4 py-2 font-medium text-white transition hover:bg-purple-500 active:scale-95"
            >
              Load posts
            </button>
            <input
              type="text"
              placeholder="Фильтр по тегу"
              value={filterTag}
              onChange={(e) => setFilterTag(e.target.value)}
              className="rounded border border-white/20 bg-zinc-900 p-2 text-white placeholder-zinc-500 outline-none focus:border-purple-500"
            />
          </div>
        </section>
      </main>

      {/* Статус и список — на всю ширину под колонками */}
      <div className="mx-auto w-full max-w-5xl px-6 pb-10">
        <p className="mb-6 text-center text-sm text-zinc-400">{message}</p>

        {filteredPosts.length === 0 ? (
          <p className="text-center text-zinc-500">Публикаций нет</p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {filteredPosts.map((post, index) => (
              <div
                key={index}
                className="rounded-xl border border-white/10 bg-white/5 p-4"
              >
                <p className="mb-2 break-words text-white">{post.content}</p>
                <p className="mb-2 text-sm text-blue-400">Тег: {post.tag}</p>
                <p className="break-all text-xs text-zinc-400">
                  Автор: {post.user}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}